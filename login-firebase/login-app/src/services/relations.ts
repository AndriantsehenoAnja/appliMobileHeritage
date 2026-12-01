import { collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from '@/firebase/config';
import type { Relation, TypeRelation } from '@/types/famille';

export async function listerRelations(familyId: string): Promise<Relation[]> {
  const snap = await getDocs(query(collection(db, 'person_relationships'), where('family_id', '==', familyId)));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      family_id: x.family_id,
      person_id: x.person_id,
      related_person_id: x.related_person_id,
      relationship_type: x.relationship_type,
      created_by: x.created_by,
    } satisfies Relation;
  });
}

/**
 * parent : `a` est le parent de `b`.
 * spouse : `a` et `b` sont conjoints (l'ordre est normalisé pour garantir l'unicité).
 */
export async function ajouterRelation(
  familyId: string, uid: string, type: TypeRelation, a: string, b: string,
): Promise<void> {
  const [personId, relatedId] = type === 'spouse' && a > b ? [b, a] : [a, b];
  await setDoc(doc(db, 'person_relationships', `${type}_${personId}_${relatedId}`), {
    family_id: familyId,
    person_id: personId,
    related_person_id: relatedId,
    relationship_type: type,
    created_by: uid,
    created_at: serverTimestamp(),
  });
}

export async function supprimerRelation(id: string): Promise<void> {
  await deleteDoc(doc(db, 'person_relationships', id));
}
