import { computed, ref, watch } from 'vue';
import { useAuth } from '@/composables/useAuth';
import { mesFamilles } from '@/services/familles';
import { invitationsRecues } from '@/services/invitations';
import { lireProfil } from '@/services/profil';
import type { FamilleAvecRole, Invitation } from '@/types/famille';

const CLE = 'familleActive';
const lireCle = (): string | null => {
  try { return localStorage.getItem(CLE); } catch { return null; }
};
const ecrireCle = (v: string | null) => {
  try { v ? localStorage.setItem(CLE, v) : localStorage.removeItem(CLE); } catch { /* stockage indisponible */ }
};

const familles = ref<FamilleAvecRole[]>([]);
const invitationsEnAttente = ref<Invitation[]>([]);
const familleActiveId = ref<string | null>(lireCle());
const chargement = ref(false);
const erreur = ref('');

const { utilisateur } = useAuth();

const familleActive = computed(() => familles.value.find((f) => f.famille.id === familleActiveId.value) ?? null);
const monRole = computed(() => familleActive.value?.role ?? null);

function choisir(id: string | null) {
  familleActiveId.value = id;
  ecrireCle(id);
}

function reinitialiser() {
  familles.value = [];
  invitationsEnAttente.value = [];
  erreur.value = '';
}

async function recharger(): Promise<void> {
  const u = utilisateur.value;
  if (!u) return reinitialiser();
  chargement.value = true;
  erreur.value = '';
  try {
    const [f, inv] = await Promise.all([
      mesFamilles(u.uid),
      u.email ? invitationsRecues(u.email) : Promise.resolve([]),
    ]);
    familles.value = f;
    invitationsEnAttente.value = inv;
    if (!f.some((x) => x.famille.id === familleActiveId.value)) choisir(f[0]?.famille.id ?? null);
  } catch (e) {
    console.error(e);
    erreur.value = 'Impossible de charger vos espaces familiaux (réseau ou règles Firestore).';
  } finally {
    chargement.value = false;
  }
}

/** Prénom / nom du profil de l'utilisateur (vides s'il n'a pas encore complété son profil). */
async function nomsUtilisateur(): Promise<{ first_name: string; last_name: string }> {
  const u = utilisateur.value;
  if (!u) return { first_name: '', last_name: '' };
  try {
    const p = await lireProfil(u.uid);
    return { first_name: p?.first_name ?? '', last_name: p?.last_name ?? '' };
  } catch {
    return { first_name: '', last_name: '' };
  }
}

// Recharge automatiquement à chaque connexion / déconnexion
watch(utilisateur, () => { void recharger(); }, { immediate: true });

export function useFamille() {
  return {
    familles, familleActive, familleActiveId, monRole, invitationsEnAttente,
    chargement, erreur, recharger, choisir, nomsUtilisateur,
  };
}
