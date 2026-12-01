import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import type { Famille, FamilleAvecRole, Membre, Role } from '@/types/famille';

export const idMembre = (familyId: string, uid: string) => `${familyId}_${uid}`;

interface Utilisateur { uid: string; email: string }
interface Noms { first_name: string; last_name: string }
export interface DonneesFamille { name: string; description: string | null; cover_image: string | null }

/** Crée l'espace ET le membre « owner » dans le même lot (exigé par les règles). */
export async function creerFamille(u: Utilisateur, noms: Noms, d: DonneesFamille): Promise<string> {
  const refFamille = doc(collection(db, 'families'));
  const lot = writeBatch(db);
  lot.set(refFamille, {
    ...d,
    created_by: u.uid,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  });
  lot.set(doc(db, 'family_members', idMembre(refFamille.id, u.uid)), {
    family_id: refFamille.id,
    user_id: u.uid,
    role: 'owner',
    first_name: noms.first_name,
    last_name: noms.last_name,
    email: u.email.toLowerCase(),
    joined_at: serverTimestamp(),
  });
  await lot.commit();
  return refFamille.id;
}

export async function mesFamilles(uid: string): Promise<FamilleAvecRole[]> {
  const snap = await getDocs(query(collection(db, 'family_members'), where('user_id', '==', uid)));
  const liste = await Promise.all(
    snap.docs.map(async (m) => {
      const { family_id, role } = m.data();
      const f = await getDoc(doc(db, 'families', family_id));
      if (!f.exists()) return null;
      const d = f.data();
      const famille: Famille = {
        id: f.id,
        name: d.name,
        description: d.description ?? null,
        cover_image: d.cover_image ?? null,
        created_by: d.created_by,
      };
      return { famille, role: role as Role } satisfies FamilleAvecRole;
    }),
  );
  return liste
    .filter((x): x is FamilleAvecRole => x !== null)
    .sort((a, b) => a.famille.name.localeCompare(b.famille.name));
}

export async function modifierFamille(id: string, d: DonneesFamille): Promise<void> {
  await updateDoc(doc(db, 'families', id), { ...d, updated_at: serverTimestamp() });
}

async function supprimerParLots(refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += 400) {
    const lot = writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => lot.delete(r));
    await lot.commit();
  }
}

/** Firestore ne supprime pas en cascade : on efface tout à la main (réservé au propriétaire). */
export async function supprimerFamille(familyId: string, uid: string): Promise<void> {
  const parFamille = (nom: string) => getDocs(query(collection(db, nom), where('family_id', '==', familyId)));
  const [personnes, relations, invitations, membres] = await Promise.all([
    parFamille('persons'),
    parFamille('person_relationships'),
    parFamille('family_invitations'),
    parFamille('family_members'),
  ]);
  const moi = idMembre(familyId, uid);
  await supprimerParLots([
    ...relations.docs.map((d) => d.ref),
    ...personnes.docs.map((d) => d.ref),
    ...invitations.docs.map((d) => d.ref),
    ...membres.docs.filter((d) => d.id !== moi).map((d) => d.ref),
  ]);
  // Le propriétaire et l'espace partent ensemble (les règles l'exigent)
  const lot = writeBatch(db);
  lot.delete(doc(db, 'family_members', moi));
  lot.delete(doc(db, 'families', familyId));
  await lot.commit();
}

export async function listerMembres(familyId: string): Promise<Membre[]> {
  const snap = await getDocs(query(collection(db, 'family_members'), where('family_id', '==', familyId)));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Membre, 'id'>) }))
    .sort((a, b) => a.email.localeCompare(b.email));
}

export async function changerRole(familyId: string, uid: string, role: Role): Promise<void> {
  await updateDoc(doc(db, 'family_members', idMembre(familyId, uid)), { role });
}

/** Sert aussi à quitter un espace (uid = soi-même). */
export async function retirerMembre(familyId: string, uid: string): Promise<void> {
  await deleteDoc(doc(db, 'family_members', idMembre(familyId, uid)));
}

/** Répercute un changement de nom du profil sur les fiches « membre » de l'utilisateur. */
export async function synchroniserNom(uid: string, noms: Noms): Promise<void> {
  const snap = await getDocs(query(collection(db, 'family_members'), where('user_id', '==', uid)));
  await Promise.all(snap.docs.map((d) => updateDoc(d.ref, { first_name: noms.first_name, last_name: noms.last_name })));
}
