<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Accueil</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding ion-text-center">
      <ion-avatar class="avatar">
        <img v-if="profil?.profile_photo" :src="profil.profile_photo" alt="Photo de profil" />
        <ion-icon v-else :icon="personOutline" class="avatar-vide" />
      </ion-avatar>

      <h2>{{ nomComplet || 'Bienvenue' }}</h2>
      <p>{{ utilisateur?.email }}</p>
      <p v-if="profilVide" class="astuce">Complétez vos informations personnelles.</p>

      <ion-button expand="block" class="bouton" @click="router.push('/profil')">
        {{ profilVide ? 'Compléter mon profil' : 'Modifier mon profil' }}
      </ion-button>
      <ion-button expand="block" color="medium" fill="outline" class="bouton" @click="quitter">
        Se déconnecter
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonAvatar, IonButton, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { personOutline } from 'ionicons/icons';
import { useAuth } from '@/composables/useAuth';
import { lireProfil, type Profil } from '@/services/profil';

const router = useRouter();
const { utilisateur, deconnexion } = useAuth();
const profil = ref<Profil | null>(null);

const nomComplet = computed(() => `${profil.value?.first_name ?? ''} ${profil.value?.last_name ?? ''}`.trim());
const profilVide = computed(() => !nomComplet.value);

onIonViewWillEnter(async () => {
  const u = utilisateur.value;
  if (!u) return;
  try {
    profil.value = await lireProfil(u.uid);
  } catch {
    profil.value = null;
  }
});

async function quitter() {
  await deconnexion();
  await router.replace('/login');
}
</script>

<style scoped>
.avatar { width: 112px; height: 112px; margin: 32px auto 8px;
  display: flex; align-items: center; justify-content: center;
  background: var(--ion-color-light); }
.avatar-vide { font-size: 56px; color: var(--ion-color-medium); }
.astuce { color: var(--ion-color-medium); }
.bouton { max-width: 420px; margin: 12px auto; }
</style>
