<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />

      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="profil" href="/tabs/profil">
          <ion-icon :icon="personCircleOutline" />
          <ion-label>Profil</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="famille" href="/tabs/famille">
          <ion-icon :icon="homeOutline" />
          <ion-label>Famille</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="personnes" href="/tabs/personnes">
          <ion-icon :icon="peopleOutline" />
          <ion-label>Personnes</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="invitations" href="/tabs/invitations">
          <ion-icon :icon="mailOutline" />
          <ion-label>Invitations</ion-label>
          <ion-badge v-if="invitationsEnAttente.length > 0" color="secondary">{{ invitationsEnAttente.length }}</ion-badge>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonBadge, IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { homeOutline, mailOutline, peopleOutline, personCircleOutline } from 'ionicons/icons';
import { useFamille } from '@/composables/useFamille';

const { invitationsEnAttente } = useFamille();
</script>
