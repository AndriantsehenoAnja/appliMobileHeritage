<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Espace familial</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-refresher slot="fixed" @ionRefresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <ion-note v-if="erreur" color="danger" class="bloc">{{ erreur }}</ion-note>
      <ion-spinner v-if="chargement && familles.length === 0" name="dots" class="spinner" />

      <!-- Espace actif -->
      <ion-card v-if="familleActive">
        <div class="couverture" :style="familleActive.famille.cover_image ? { backgroundImage: `url(${familleActive.famille.cover_image})` } : {}">
          <ion-icon v-if="!familleActive.famille.cover_image" :icon="homeOutline" />
        </div>
        <ion-card-header>
          <ion-card-subtitle>Espace actif · {{ LIBELLE_ROLE[familleActive.role] }}</ion-card-subtitle>
          <ion-card-title>{{ familleActive.famille.name }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p v-if="familleActive.famille.description">{{ familleActive.famille.description }}</p>
          <p v-else class="discret">Aucune description.</p>
          <div class="actions">
            <ion-button v-if="peut.gererFamille(monRole)" size="small" fill="outline" @click="modifier">
              <ion-icon slot="start" :icon="createOutline" />Modifier
            </ion-button>
            <ion-button v-if="monRole && monRole !== 'owner'" size="small" fill="outline" color="medium" @click="quitter">
              <ion-icon slot="start" :icon="exitOutline" />Quitter
            </ion-button>
            <ion-button v-if="peut.supprimerFamille(monRole)" size="small" fill="outline" color="danger" @click="supprimer">
              <ion-icon slot="start" :icon="trashOutline" />Supprimer
            </ion-button>
          </div>
        </ion-card-content>
      </ion-card>

      <!-- Aucun espace -->
      <div v-else-if="!chargement" class="vide ion-text-center">
        <ion-icon :icon="homeOutline" />
        <h2>Aucun espace familial</h2>
        <p>Créez le vôtre, ou acceptez une invitation reçue (onglet Invitations).</p>
      </div>

      <!-- Mes espaces -->
      <ion-list v-if="familles.length > 1" inset>
        <ion-list-header><ion-label>Mes espaces</ion-label></ion-list-header>
        <ion-item v-for="x in familles" :key="x.famille.id" button detail="false" @click="choisir(x.famille.id)">
          <ion-label>
            <h3>{{ x.famille.name }}</h3>
            <p>{{ LIBELLE_ROLE[x.role] }}</p>
          </ion-label>
          <ion-icon v-if="x.famille.id === familleActiveId" slot="end" :icon="checkmarkCircle" color="secondary" />
        </ion-item>
      </ion-list>

      <ion-button expand="block" class="ion-margin-top" @click="creer">
        <ion-icon slot="start" :icon="addOutline" />
        Créer un espace familial
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent,
  IonHeader, IonIcon, IonItem, IonLabel, IonList, IonListHeader, IonNote, IonPage, IonRefresher,
  IonRefresherContent, IonSpinner, IonTitle, IonToolbar, modalController, onIonViewWillEnter,
} from '@ionic/vue';
import { addOutline, checkmarkCircle, createOutline, exitOutline, homeOutline, trashOutline } from 'ionicons/icons';
import FamilleModal from '@/components/FamilleModal.vue';
import { useAuth } from '@/composables/useAuth';
import { useFamille } from '@/composables/useFamille';
import { creerFamille, modifierFamille, retirerMembre, supprimerFamille, type DonneesFamille } from '@/services/familles';
import { LIBELLE_ROLE, peut, type Famille } from '@/types/famille';
import { confirmer, notifier } from '@/utils/ui';

const { utilisateur } = useAuth();
const {
  familles, familleActive, familleActiveId, monRole, chargement, erreur, recharger, choisir, nomsUtilisateur,
} = useFamille();

onIonViewWillEnter(() => { void recharger(); });

async function rafraichir(ev: CustomEvent) {
  await recharger();
  (ev.target as HTMLIonRefresherElement).complete();
}

async function ouvrirFormulaire(famille: Famille | null) {
  const modal = await modalController.create({ component: FamilleModal, componentProps: { famille } });
  await modal.present();
  const { data, role } = await modal.onWillDismiss<DonneesFamille>();
  return role === 'confirm' && data ? data : null;
}

async function creer() {
  const u = utilisateur.value;
  if (!u?.email) return;
  const donnees = await ouvrirFormulaire(null);
  if (!donnees) return;
  try {
    const id = await creerFamille({ uid: u.uid, email: u.email }, await nomsUtilisateur(), donnees);
    await recharger();
    choisir(id);
    await notifier('Espace familial créé.', 'success');
  } catch (e) {
    console.error(e);
    await notifier("La création a échoué. Vérifiez les règles Firestore et votre connexion.");
  }
}

async function modifier() {
  const actif = familleActive.value;
  if (!actif) return;
  const donnees = await ouvrirFormulaire(actif.famille);
  if (!donnees) return;
  try {
    await modifierFamille(actif.famille.id, donnees);
    await recharger();
    await notifier('Espace mis à jour.', 'success');
  } catch (e) {
    console.error(e);
    await notifier('La modification a échoué.');
  }
}

async function quitter() {
  const u = utilisateur.value;
  const actif = familleActive.value;
  if (!u || !actif) return;
  if (!(await confirmer('Quitter', `Quitter l'espace « ${actif.famille.name} » ?`, 'Quitter'))) return;
  try {
    await retirerMembre(actif.famille.id, u.uid);
    await recharger();
    await notifier('Vous avez quitté cet espace.', 'medium');
  } catch (e) {
    console.error(e);
    await notifier('Impossible de quitter cet espace.');
  }
}

async function supprimer() {
  const u = utilisateur.value;
  const actif = familleActive.value;
  if (!u || !actif) return;
  const ok = await confirmer(
    'Supprimer l\'espace',
    `« ${actif.famille.name} » sera supprimé avec toutes ses personnes, ses membres et ses invitations. Cette action est irréversible.`,
    'Supprimer',
  );
  if (!ok) return;
  try {
    await supprimerFamille(actif.famille.id, u.uid);
    await recharger();
    await notifier('Espace supprimé.', 'medium');
  } catch (e) {
    console.error(e);
    await notifier('La suppression a échoué.');
  }
}
</script>

<style scoped>
.couverture { height: 140px; background: var(--ion-color-light) center / cover no-repeat;
  display: flex; align-items: center; justify-content: center; font-size: 56px; color: var(--ion-color-medium); }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.discret { color: var(--ion-color-medium); }
.vide { margin: 40px 0 16px; color: var(--ion-color-medium); }
.vide ion-icon { font-size: 64px; }
.spinner { display: block; margin: 32px auto; }
.bloc { display: block; margin-bottom: 12px; }
</style>
