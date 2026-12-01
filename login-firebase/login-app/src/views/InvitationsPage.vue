<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Invitations et rôles</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <!-- 1. Invitations reçues -->
      <ion-list v-if="invitationsEnAttente.length > 0" inset>
        <ion-list-header><ion-label>Invitations reçues</ion-label></ion-list-header>
        <ion-item v-for="inv in invitationsEnAttente" :key="inv.token" lines="full">
          <ion-label class="ion-text-wrap">
            <h2>{{ inv.family_name }}</h2>
            <p>Rôle proposé : {{ LIBELLE_ROLE[inv.role] }} · expire le {{ formaterDate(inv.expires_at) }}</p>
            <div class="boutons">
              <ion-button size="small" @click="accepter(inv)">Accepter</ion-button>
              <ion-button size="small" fill="outline" color="medium" @click="refuser(inv)">Refuser</ion-button>
            </div>
          </ion-label>
        </ion-item>
      </ion-list>

      <div v-if="!familleActive" class="vide ion-text-center">
        <ion-icon :icon="mailOutline" />
        <p>Sélectionnez ou créez un espace familial pour gérer ses membres.</p>
        <ion-button fill="outline" router-link="/tabs/famille">Espace familial</ion-button>
      </div>

      <template v-else>
        <h2 class="titre">{{ familleActive.famille.name }}</h2>

        <!-- 2. Membres et rôles -->
        <ion-list inset>
          <ion-list-header><ion-label>Membres ({{ membres.length }})</ion-label></ion-list-header>
          <ion-item v-for="m in membres" :key="m.id">
            <ion-label class="ion-text-wrap">
              <h3>{{ nomMembre(m) }}<span v-if="m.user_id === utilisateur?.uid"> (vous)</span></h3>
              <p>{{ m.email }}</p>
            </ion-label>
            <template v-if="m.user_id !== utilisateur?.uid && peut.agirSurMembre(monRole, m.role)">
              <ion-select slot="end" :value="m.role" interface="popover" aria-label="Rôle"
                @ionChange="changer(m, $event.detail.value)">
                <ion-select-option v-for="r in rolesAttribuables" :key="r" :value="r">{{ LIBELLE_ROLE[r] }}</ion-select-option>
              </ion-select>
              <ion-button slot="end" fill="clear" color="danger" aria-label="Retirer" @click="retirer(m)">
                <ion-icon slot="icon-only" :icon="trashOutline" />
              </ion-button>
            </template>
            <ion-badge v-else slot="end" :color="m.role === 'owner' ? 'secondary' : 'medium'">{{ LIBELLE_ROLE[m.role] }}</ion-badge>
          </ion-item>
        </ion-list>

        <!-- 3. Inviter -->
        <ion-card v-if="peut.gererFamille(monRole)">
          <ion-card-header><ion-card-title>Inviter un membre</ion-card-title></ion-card-header>
          <ion-card-content>
            <ion-input v-model="emailInvite" type="email" label="Adresse e-mail" label-placement="floating"
              fill="outline" inputmode="email" class="champ" />
            <ion-select v-model="roleInvite" label="Rôle" label-placement="floating" fill="outline"
              interface="popover" class="champ">
              <ion-select-option v-for="r in rolesAttribuables" :key="r" :value="r">{{ LIBELLE_ROLE[r] }}</ion-select-option>
            </ion-select>
            <ion-button expand="block" :disabled="envoiEnCours" @click="envoyer">
              <ion-spinner v-if="envoiEnCours" name="dots" /><span v-else>Envoyer l'invitation</span>
            </ion-button>
            <p class="note">
              Aucun e-mail n'est envoyé : la personne doit se connecter (ou créer un compte) avec cette adresse,
              puis accepter l'invitation dans cet onglet. Validité : 7 jours.
            </p>
          </ion-card-content>
        </ion-card>

        <!-- 4. Invitations envoyées -->
        <ion-list v-if="peut.gererFamille(monRole) && envoyees.length > 0" inset>
          <ion-list-header><ion-label>Invitations envoyées</ion-label></ion-list-header>
          <ion-item v-for="inv in envoyees" :key="inv.token">
            <ion-label class="ion-text-wrap">
              <h3>{{ inv.email }}</h3>
              <p>{{ LIBELLE_ROLE[inv.role] }} · {{ LIBELLE_STATUT[inv.status] }} · {{ formaterDate(inv.expires_at) }}</p>
            </ion-label>
            <ion-button v-if="inv.status === 'pending'" slot="end" fill="clear" color="medium" @click="annuler(inv)">
              Annuler
            </ion-button>
          </ion-item>
        </ion-list>

        <!-- 5. Légende -->
        <ion-list inset>
          <ion-list-header><ion-label>À propos des rôles</ion-label></ion-list-header>
          <ion-item v-for="r in ROLES_ORDRE" :key="r" lines="none">
            <ion-label class="ion-text-wrap">
              <h3>{{ LIBELLE_ROLE[r] }}</h3>
              <p>{{ DESCRIPTION_ROLE[r] }}</p>
            </ion-label>
          </ion-item>
        </ion-list>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  IonBadge, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonContent, IonHeader,
  IonIcon, IonInput, IonItem, IonLabel, IonList, IonListHeader, IonPage, IonRefresher,
  IonRefresherContent, IonSelect, IonSelectOption, IonSpinner, IonTitle, IonToolbar, onIonViewWillEnter,
} from '@ionic/vue';
import { mailOutline, trashOutline } from 'ionicons/icons';
import { useAuth } from '@/composables/useAuth';
import { useFamille } from '@/composables/useFamille';
import { changerRole, listerMembres, retirerMembre } from '@/services/familles';
import {
  accepterInvitation, annulerInvitation, invitationsDeLaFamille, inviter, refuserInvitation,
} from '@/services/invitations';
import {
  DESCRIPTION_ROLE, LIBELLE_ROLE, peut, ROLES_ORDRE,
  type Invitation, type Membre, type Role, type RoleInvitable, type StatutInvitation,
} from '@/types/famille';
import { confirmer, formaterDate, notifier } from '@/utils/ui';

const LIBELLE_STATUT: Record<StatutInvitation, string> = {
  pending: 'En attente', accepted: 'Acceptée', expired: 'Expirée', cancelled: 'Annulée',
};

const { utilisateur } = useAuth();
const {
  familleActive, familleActiveId, monRole, invitationsEnAttente, recharger, choisir, nomsUtilisateur,
} = useFamille();

const membres = ref<Membre[]>([]);
const envoyees = ref<Invitation[]>([]);
const emailInvite = ref('');
const roleInvite = ref<RoleInvitable>('reader');
const envoiEnCours = ref(false);

const rolesAttribuables = computed(() => peut.rolesAttribuables(monRole.value));

function nomMembre(m: Membre) {
  return `${m.first_name} ${m.last_name}`.trim() || m.email;
}

async function charger() {
  const id = familleActiveId.value;
  if (!id || !familleActive.value) {
    membres.value = [];
    envoyees.value = [];
    return;
  }
  try {
    membres.value = await listerMembres(id);
    envoyees.value = peut.gererFamille(monRole.value) ? await invitationsDeLaFamille(id) : [];
  } catch (e) {
    console.error(e);
    await notifier('Impossible de charger les membres.');
  }
}

async function toutRecharger() {
  await recharger();
  await charger();
}

onIonViewWillEnter(toutRecharger);
watch(familleActiveId, charger);

async function rafraichir(ev: CustomEvent) {
  await toutRecharger();
  (ev.target as HTMLIonRefresherElement).complete();
}

/* ----- invitations reçues ----- */
async function accepter(inv: Invitation) {
  const u = utilisateur.value;
  if (!u?.email) return;
  try {
    await accepterInvitation(inv, { uid: u.uid, email: u.email }, await nomsUtilisateur());
    await recharger();
    choisir(inv.family_id);
    await charger();
    await notifier(`Vous avez rejoint « ${inv.family_name} ».`, 'success');
  } catch (e) {
    console.error(e);
    await notifier("Impossible d'accepter : l'invitation a peut-être expiré ou été annulée.");
    await toutRecharger();
  }
}

async function refuser(inv: Invitation) {
  try {
    await refuserInvitation(inv.token);
    await recharger();
    await notifier('Invitation refusée.', 'medium');
  } catch (e) {
    console.error(e);
    await notifier('Impossible de refuser cette invitation.');
  }
}

/* ----- invitations envoyées ----- */
async function envoyer() {
  const u = utilisateur.value;
  const actif = familleActive.value;
  if (!u || !actif) return;
  const mail = emailInvite.value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return void notifier("L'adresse e-mail n'est pas valide.");
  if (membres.value.some((m) => m.email === mail)) return void notifier('Cette personne est déjà membre.');
  if (envoyees.value.some((i) => i.email === mail && i.status === 'pending')) {
    return void notifier('Une invitation est déjà en attente pour cette adresse.');
  }
  envoiEnCours.value = true;
  try {
    await inviter({
      familyId: actif.famille.id, familyName: actif.famille.name, email: mail, role: roleInvite.value, uid: u.uid,
    });
    emailInvite.value = '';
    await charger();
    await notifier('Invitation créée.', 'success');
  } catch (e) {
    console.error(e);
    await notifier("L'invitation a échoué. Vérifiez vos droits.");
  } finally {
    envoiEnCours.value = false;
  }
}

async function annuler(inv: Invitation) {
  try {
    await annulerInvitation(inv.token);
    await charger();
    await notifier('Invitation annulée.', 'medium');
  } catch (e) {
    console.error(e);
    await notifier("Impossible d'annuler cette invitation.");
  }
}

/* ----- membres ----- */
async function changer(m: Membre, role: Role) {
  if (role === m.role) return;
  try {
    await changerRole(m.family_id, m.user_id, role);
    await notifier('Rôle mis à jour.', 'success');
  } catch (e) {
    console.error(e);
    await notifier('Changement de rôle refusé.');
  }
  await charger();
}

async function retirer(m: Membre) {
  if (!(await confirmer('Retirer', `Retirer ${nomMembre(m)} de cet espace ?`, 'Retirer'))) return;
  try {
    await retirerMembre(m.family_id, m.user_id);
    await notifier('Membre retiré.', 'medium');
  } catch (e) {
    console.error(e);
    await notifier('Impossible de retirer ce membre.');
  }
  await charger();
}
</script>

<style scoped>
.titre { margin: 0 0 8px 16px; font-size: 1.1rem; color: var(--ion-color-medium); }
.boutons { display: flex; gap: 8px; margin-top: 8px; }
.champ { margin-bottom: 16px; }
.note { font-size: 0.8rem; color: var(--ion-color-medium); margin-top: 12px; }
.vide { margin: 32px 0; color: var(--ion-color-medium); }
.vide ion-icon { font-size: 64px; }
</style>
