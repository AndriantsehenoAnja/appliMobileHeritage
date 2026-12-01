import {
  addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import type { DonneesPersonne, Personne } from '@/types/famille';

export async function listerPersonnes(familyId: string): Promise<Personne[]> {
  const snap = await getDocs(query(collection(db, 'persons'), where('family_id', '==', familyId)));
  return snap.docs
    .map((d) => {
      const x = d.data();
      return {
        id: d.id,
        family_id: x.family_id,
        first_name: x.first_name ?? '',
        last_name: x.last_name ?? '',
        gender: x.gender ?? 'unknown',
        birth_date: x.birth_date ?? null,
        birth_place: x.birth_place ?? null,
        death_date: x.death_date ?? null,
        death_place: x.death_place ?? null,
        biography: x.biography ?? null,
        profile_photo: x.profile_photo ?? null,
        created_by: x.created_by ?? null,
      } satisfies Personne;
    })
    .sort((a, b) => a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name));
}

export async function creerPersonne(familyId: string, uid: string, d: DonneesPersonne): Promise<void> {
  await addDoc(collection(db, 'persons'), {
    ...d,
    family_id: familyId,
    created_by: uid,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  });
}

export async function modifierPersonne(id: string, d: DonneesPersonne): Promise<void> {
  await updateDoc(doc(db, 'persons', id), { ...d, updated_at: serverTimestamp() });
}

export async function supprimerPersonne(id: string): Promise<void> {
  await deleteDoc(doc(db, 'persons', id));
}
