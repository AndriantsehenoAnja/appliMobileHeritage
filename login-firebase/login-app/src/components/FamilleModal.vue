<template>
  <ion-header>
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button @click="modalController.dismiss(null, 'cancel')">Annuler</ion-button>
      </ion-buttons>
      <ion-title>{{ famille ? "Modifier l'espace" : 'Nouvel espace familial' }}</ion-title>
      <ion-buttons slot="end">
        <ion-button :strong="true" @click="valider">{{ famille ? 'Enregistrer' : 'Créer' }}</ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>

  <ion-content class="ion-padding">
    <div class="couverture" :style="couverture ? { backgroundImage: `url(${couverture})` } : {}">
      <ion-icon v-if="!couverture" :icon="imageOutline" />
    </div>
    <div class="ion-text-center">
      <ion-button fill="clear" size="small" @click="inputFichier?.click()">
        {{ couverture ? "Changer l'image de couverture" : 'Ajouter une image de couverture' }}
      </ion-button>
      <ion-button v-if="couverture" fill="clear" size="small" color="medium" @click="couverture = null">Retirer</ion-button>
      <input ref="inputFichier" type="file" accept="image/*" hidden @change="choisirImage" />
    </div>

    <ion-input v-model="nom" label="Nom de l'espace" label-placement="floating" fill="outline"
      maxlength="150" placeholder="ex. Famille Rakoto" class="champ" />
    <ion-textarea v-model="description" label="Description (facultatif)" label-placement="floating" fill="outline"
      :rows="4" maxlength="2000" class="champ" />
    <ion-note v-if="erreur" color="danger">{{ erreur }}</ion-note>
  </ion-content>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonNote, IonTextarea,
  IonTitle, IonToolbar, modalController,
} from '@ionic/vue';
import { imageOutline } from 'ionicons/icons';
import { reduireImage } from '@/utils/image';
import type { Famille } from '@/types/famille';

const props = defineProps<{ famille: Famille | null }>();

const nom = ref(props.famille?.name ?? '');
const description = ref(props.famille?.description ?? '');
const couverture = ref<string | null>(props.famille?.cover_image ?? null);
const erreur = ref('');
const inputFichier = ref<HTMLInputElement | null>(null);

async function choisirImage(e: Event) {
  const input = e.target as HTMLInputElement;
  const f = input.files?.[0];
  input.value = '';
  if (!f) return;
  try {
    couverture.value = await reduireImage(f, 800, 400, 0.7);
  } catch {
    erreur.value = "Cette image n'a pas pu être lue.";
  }
}

function valider() {
  if (!nom.value.trim()) {
    erreur.value = "Le nom de l'espace est obligatoire.";
    return;
  }
  modalController.dismiss(
    {
      name: nom.value.trim(),
      description: description.value.trim() || null,
      cover_image: couverture.value,
    },
    'confirm',
  );
}
</script>

<style scoped>
.couverture {
  height: 140px; border-radius: 12px; margin-bottom: 8px;
  background: var(--ion-color-light) center / cover no-repeat;
  display: flex; align-items: center; justify-content: center;
  font-size: 48px; color: var(--ion-color-medium);
}
.champ { margin-top: 16px; }
</style>
