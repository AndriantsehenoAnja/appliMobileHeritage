import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';

/** Champs identiques à la table SQL `users` (sans password_hash : géré par Firebase Auth). */
export interface Profil {
  first_name: string;
  last_name: string;
  email: string;
  profile_photo: string | null; // image réduite en data URL (JPEG)
}

// Collection « users », un document par utilisateur, dont l'id = uid Firebase
const refProfil = (uid: string) => doc(db, 'users', uid);

export async function lireProfil(uid: string): Promise<Profil | null> {
  const snap = await getDoc(refProfil(uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    first_name: d.first_name ?? '',
    last_name: d.last_name ?? '',
    email: d.email ?? '',
    profile_photo: d.profile_photo ?? null,
  };
}

export async function enregistrerProfil(uid: string, profil: Profil): Promise<void> {
  const existant = await getDoc(refProfil(uid));
  await setDoc(
    refProfil(uid),
    {
      ...profil,
      // created_at n'est écrit qu'à la première sauvegarde
      ...(existant.exists() ? {} : { created_at: serverTimestamp() }),
      updated_at: serverTimestamp(),
    },
    { merge: true },
  );
}

/** Recadre en carré et réduit l'image pour rester très en dessous de la limite de 1 Mo d'un document Firestore. */
export function reduireImage(fichier: File, taille = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const cote = Math.min(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = taille;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return reject(new Error('canvas indisponible'));
      }
      ctx.drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, taille, taille);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image illisible'));
    };
    img.src = url;
  });
}
