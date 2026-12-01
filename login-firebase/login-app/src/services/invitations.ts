import {
  collection, doc, getDocs, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { idMembre } from '@/services/familles';
import type { Invitation, RoleInvitable } from '@/types/famille';

const JOURS_VALIDITE = 7;

function nouveauToken(): string {
  const octets = new Uint8Array(24);
  crypto.getRandomValues(octets);
  return Array.from(octets, (b) => b.toString(16).padStart(2, '0')).join('');
}

function versInvitation(id: string, d: Record<string, any>): Invitation {
  const expire: Date = d.expires_at?.toDate?.() ?? new Date(0);
  const statut = d.status === 'pending' && expire.getTime() < Date.now() ? 'expired' : d.status;
  return {
    token: id,
    family_id: d.family_id,
    family_name: d.family_name ?? '',
    email: d.email,
    role: d.role,
    invited_by: d.invited_by,
    status: statut,
    expires_at: expire,
  };
}

export async function inviter(p: {
  familyId: string; familyName: string; email: string; role: RoleInvitable; uid: string;
}): Promise<void> {
  const token = nouveauToken();
  await setDoc(doc(db, 'family_invitations', token), {
    family_id: p.familyId,
    family_name: p.familyName,
    email: p.email.trim().toLowerCase(),
    role: p.role,
    invited_by: p.uid,
    token,
    status: 'pending',
    expires_at: Timestamp.fromDate(new Date(Date.now() + JOURS_VALIDITE * 86_400_000)),
    created_at: serverTimestamp(),
  });
}

export async function invitationsDeLaFamille(familyId: string): Promise<Invitation[]> {
  const snap = await getDocs(query(collection(db, 'family_invitations'), where('family_id', '==', familyId)));
  return snap.docs.map((d) => versInvitation(d.id, d.data()))
    .sort((a, b) => b.expires_at.getTime() - a.expires_at.getTime());
}

/** Invitations en attente et non expirées, adressées à l'e-mail de l'utilisateur. */
export async function invitationsRecues(email: string): Promise<Invitation[]> {
  const snap = await getDocs(
    query(collection(db, 'family_invitations'), where('email', '==', email.toLowerCase())),
  );
  return snap.docs.map((d) => versInvitation(d.id, d.data())).filter((i) => i.status === 'pending');
}

export async function annulerInvitation(token: string): Promise<void> {
  await updateDoc(doc(db, 'family_invitations', token), { status: 'cancelled' });
}

/** Refuser = passer l'invitation à « cancelled ». */
export const refuserInvitation = annulerInvitation;

export async function accepterInvitation(
  inv: Invitation,
  u: { uid: string; email: string },
  noms: { first_name: string; last_name: string },
): Promise<void> {
  const lot = writeBatch(db);
  lot.set(doc(db, 'family_members', idMembre(inv.family_id, u.uid)), {
    family_id: inv.family_id,
    user_id: u.uid,
    role: inv.role,
    first_name: noms.first_name,
    last_name: noms.last_name,
    email: u.email.toLowerCase(),
    invitation_id: inv.token,
    joined_at: serverTimestamp(),
  });
  lot.update(doc(db, 'family_invitations', inv.token), { status: 'accepted' });
  await lot.commit();
}
