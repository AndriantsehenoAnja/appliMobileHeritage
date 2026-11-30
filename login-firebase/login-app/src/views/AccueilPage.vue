<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Accueil</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding ion-text-center">
      <ion-icon :icon="checkmarkCircleOutline" color="secondary" style="font-size: 72px; margin-top: 48px" />
      <h2>Connecté</h2>
      <p>{{ utilisateur?.email }}</p>
      <ion-button color="medium" fill="outline" @click="quitter">Se déconnecter</ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { IonButton, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import { checkmarkCircleOutline } from 'ionicons/icons';
import { useAuth } from '@/composables/useAuth';

const router = useRouter();
const { utilisateur, deconnexion } = useAuth();

async function quitter() {
  await deconnexion();
  await router.replace('/login');
}
</script>
