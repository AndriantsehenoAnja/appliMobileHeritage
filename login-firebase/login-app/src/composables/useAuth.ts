import { ref, readonly } from 'vue';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { auth } from '@/firebase/config';

const utilisateur = ref<User | null>(null);

/** Résolu dès que Firebase a restauré (ou non) la session précédente. */
const pret = new Promise<void>((resolve) => {
  onAuthStateChanged(auth, (u) => {
    utilisateur.value = u;
    resolve();
  });
});

/** Traduit les codes d'erreur Firebase en messages lisibles. */
export function messageErreur(erreur: unknown): string {
  const code = (erreur as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return "L'adresse e-mail n'est pas valide.";
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cet e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessayez plus tard.';
    case 'auth/network-request-failed':
      return 'Problème de connexion réseau.';
    case 'auth/operation-not-allowed':
      return "La connexion par e-mail n'est pas activée dans la console Firebase.";
    default:
      return 'Une erreur est survenue. Réessayez.';
  }
}

export function useAuth() {
  const connexion = (email: string, mdp: string) => signInWithEmailAndPassword(auth, email, mdp);
  const inscription = (email: string, mdp: string) => createUserWithEmailAndPassword(auth, email, mdp);
  const reinitialiserMdp = (email: string) => sendPasswordResetEmail(auth, email);
  const deconnexion = () => signOut(auth);

  return {
    utilisateur: readonly(utilisateur),
    pret,
    connexion,
    inscription,
    reinitialiserMdp,
    deconnexion,
  };
}
