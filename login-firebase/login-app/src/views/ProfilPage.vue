<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button default-href="/accueil" text="" />
        </ion-buttons>
        <ion-title>Mes informations</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="conteneur">
        <div class="photo ion-text-center">
          <ion-avatar class="avatar" @click="choisirPhoto">
            <img v-if="profil.profile_photo" :src="profil.profile_photo" alt="Photo de profil" />
            <ion-icon v-else :icon="personOutline" class="avatar-vide" />
          </ion-avatar>
          <ion-button fill="clear" size="small" @click="choisirPhoto">
            {{ profil.profile_photo ? 'Changer la photo' : 'Ajouter une photo' }}
          </ion-button>
          <ion-button v-if="profil.profile_photo" fill="clear" size="small" color="medium" @click="profil.profile_photo = null">
            Retirer
          </ion-button>
          <input ref="inputFichier" type="file" accept="image/*" hidden @change="photoChoisie" />
        </div>

        <ion-spinner v-if="chargement" name="dots" class="spinner" />

        <form v-else @submit.prevent="enregistrer" novalidate>
          <ion-input v-model="profil.first_name" label="Prénom" label-placement="floating" fill="outline"
            autocomplete="given-name" maxlength="100" class="champ" />
          <ion-input v-model="profil.last_name" label="Nom" label-placement="floating" fill="outline"
            autocomplete="family-name" maxlength="100" class="champ" />
          <ion-input :value="profil.email" label="E-mail" label-placement="floating" fill="outline"
            readonly disabled class="champ" />

          <ion-button type="submit" expand="block" :disabled="enCours">
            <ion-spinner v-if="enCours" name="dots" />
            <span v-else>Enregistrer</span>
          </ion-button>
        </form>
      </div>

      <ion-toast :is-open="toast.ouvert" :message="toast.message" :color="toast.couleur" :duration="3000"
        position="top" @didDismiss="toast.ouvert = false" />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonAvatar, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon,
  IonInput, IonPage, IonSpinner, IonTitle, IonToast, IonToolbar, onIonViewWillEnter,
} from '@ionic/vue';
import { personOutline } from 'ionicons/icons';
import { useAuth } from '@/composables/useAuth';
import { enregistrerProfil, lireProfil, reduireImage, type Profil } from '@/services/profil';

const router = useRouter();
const { utilisateur } = useAuth();

const profil = reactive<Profil>({ first_name: '', last_name: '', email: '', profile_photo: null });
const chargement = ref(true);
const enCours = ref(false);
const inputFichier = ref<HTMLInputElement | null>(null);
const toast = reactive({ ouvert: false, message: '', couleur: 'danger' });

function notifier(message: string, couleur = 'danger') {
  Object.assign(toast, { ouvert: true, message, couleur });
}

// Recharge les données à chaque affichage de la page
onIonViewWillEnter(async () => {
  const u = utilisateur.value;
  if (!u) return;
  chargement.value = true;
  try {
    const existant = await lireProfil(u.uid);
    Object.assign(profil, existant ?? { first_name: '', last_name: '', profile_photo: null });
    profil.email = u.email ?? '';
  } catch {
    notifier('Impossible de charger votre profil.');
  } finally {
    chargement.value = false;
  }
});

function choisirPhoto() {
  inputFichier.value?.click();
}

async function photoChoisie(e: Event) {
  const input = e.target as HTMLInputElement;
  const fichier = input.files?.[0];
  input.value = '';
  if (!fichier) return;
  try {
    profil.profile_photo = await reduireImage(fichier);
  } catch {
    notifier("Cette image n'a pas pu être lue.");
  }
}

async function enregistrer() {
  const u = utilisateur.value;
  if (!u) return;
  const prenom = profil.first_name.trim();
  const nom = profil.last_name.trim();
  if (!prenom || !nom) {
    notifier('Le prénom et le nom sont obligatoires.');
    return;
  }
  enCours.value = true;
  try {
    await enregistrerProfil(u.uid, {
      first_name: prenom,
      last_name: nom,
      email: u.email ?? '',
      profile_photo: profil.profile_photo,
    });
    notifier('Informations enregistrées.', 'success');
    setTimeout(() => router.replace('/accueil'), 600);
  } catch {
    notifier("Échec de l'enregistrement. Vérifiez les règles Firestore et votre connexion.");
  } finally {
    enCours.value = false;
  }
}
</script>

<style scoped>
.conteneur { max-width: 420px; margin: 0 auto; }
.photo { margin: 8px 0 24px; }
.avatar { width: 112px; height: 112px; margin: 0 auto 8px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  background: var(--ion-color-light); }
.avatar-vide { font-size: 56px; color: var(--ion-color-medium); }
.champ { margin-bottom: 16px; }
.spinner { display: block; margin: 40px auto; }
</style>
