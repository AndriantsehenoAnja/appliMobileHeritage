<template>
  <ion-page>
    <ion-content class="ion-padding">
      <div class="conteneur">
        <div class="entete ion-text-center">
          <h2>Heritage Familial</h2>
          <ion-icon :icon="lockClosedOutline" class="logo" color="primary" />
          <h1>{{ modeInscription ? 'Créer un compte' : 'Connexion' }}</h1>
          <p>{{ modeInscription ? 'Inscrivez-vous avec votre e-mail.' : 'Connectez-vous pour continuer.' }}</p>
        </div>

        <ion-note v-if="!firebaseConfigure" color="danger" class="alerte">
          Firebase n'est pas configuré : copiez <code>.env.example</code> en <code>.env</code> et remplissez-le.
        </ion-note>

        <form @submit.prevent="valider" novalidate>
          <ion-input
            v-model="email"
            type="email"
            label="E-mail"
            label-placement="floating"
            fill="outline"
            autocomplete="email"
            inputmode="email"
            class="champ"
          />
          <ion-input
            v-model="motDePasse"
            type="password"
            label="Mot de passe"
            label-placement="floating"
            fill="outline"
            autocomplete="current-password"
            class="champ"
          >
            <ion-input-password-toggle slot="end" />
          </ion-input>

          <ion-button type="submit" expand="block" :disabled="enCours" class="ion-margin-top">
            <ion-spinner v-if="enCours" name="dots" />
            <span v-else>{{ modeInscription ? "S'inscrire" : 'Se connecter' }}</span>
          </ion-button>
        </form>

        <!-- <ion-button v-if="!modeInscription" fill="clear" size="small" expand="block" @click="motDePasseOublie">
          Mot de passe oublié ?
        </ion-button> -->
        <ion-button fill="clear" expand="block" @click="basculerMode">
          {{ modeInscription ? 'Déjà un compte ? Se connecter' : "Pas de compte ? S'inscrire" }}
        </ion-button>
      </div>

      <ion-toast
        :is-open="toast.ouvert"
        :message="toast.message"
        :color="toast.couleur"
        :duration="3500"
        position="top"
        @didDismiss="toast.ouvert = false"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle,
  IonNote, IonPage, IonSpinner, IonToast,
} from '@ionic/vue';
import { lockClosedOutline } from 'ionicons/icons';
import { messageErreur, useAuth } from '@/composables/useAuth';
import { firebaseConfigure } from '@/firebase/config';

const router = useRouter();
const { connexion, inscription, reinitialiserMdp } = useAuth();

const email = ref('');
const motDePasse = ref('');
const modeInscription = ref(false);
const enCours = ref(false);
const toast = reactive({ ouvert: false, message: '', couleur: 'danger' });

function notifier(message: string, couleur = 'danger') {
  Object.assign(toast, { ouvert: true, message, couleur });
}

function basculerMode() {
  modeInscription.value = !modeInscription.value;
}

async function valider() {
  const mail = email.value.trim();
  if (!mail || !motDePasse.value) {
    notifier('Renseignez votre e-mail et votre mot de passe.');
    return;
  }
  enCours.value = true;
  try {
    if (modeInscription.value) await inscription(mail, motDePasse.value);
    else await connexion(mail, motDePasse.value);
    await router.replace(modeInscription.value ? '/tabs/profil' : '/tabs/famille');
  } catch (e) {
    notifier(messageErreur(e));
  } finally {
    enCours.value = false;
  }
}

// async function motDePasseOublie() {
//   const mail = email.value.trim();
//   if (!mail) {
//     notifier("Saisissez d'abord votre e-mail.");
//     return;
//   }
//   try {
//     await reinitialiserMdp(mail);
//     notifier('E-mail de réinitialisation envoyé.', 'success');
//   } catch (e) {
//     notifier(messageErreur(e));
//   }
// }
</script>

<style scoped>
.conteneur {
  max-width: 420px;
  margin: 0 auto;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.entete { margin-bottom: 24px; }
.logo { font-size: 40px; padding: 20px; border-radius: 28px; margin-bottom: 4px;
  background: rgba(var(--ion-color-primary-rgb), 0.08); }
h1 { margin: 12px 0 4px; font-size: 1.75rem; font-weight: 800; }
p { margin: 0; color: var(--ion-color-medium); }
.champ { margin-bottom: 16px; }
.alerte { display: block; margin-bottom: 16px; }
</style>
