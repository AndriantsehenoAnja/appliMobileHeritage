<template>
  <ion-header>
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button @click="modalController.dismiss(null, 'cancel')">{{ lectureSeule ? 'Fermer' : 'Annuler' }}</ion-button>
      </ion-buttons>
      <ion-title>{{ personne ? (lectureSeule ? 'Fiche' : 'Modifier') : 'Nouvelle personne' }}</ion-title>
      <ion-buttons v-if="!lectureSeule" slot="end">
        <ion-button :strong="true" @click="valider">Enregistrer</ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>

  <ion-content class="ion-padding">
    <div class="ion-text-center">
      <ion-avatar class="avatar" @click="!lectureSeule && inputFichier?.click()">
        <img v-if="f.profile_photo" :src="f.profile_photo" alt="Photo" />
        <ion-icon v-else :icon="personOutline" class="avatar-vide" />
      </ion-avatar>
      <template v-if="!lectureSeule">
        <ion-button fill="clear" size="small" @click="inputFichier?.click()">
          {{ f.profile_photo ? 'Changer la photo' : 'Ajouter une photo' }}
        </ion-button>
        <ion-button v-if="f.profile_photo" fill="clear" size="small" color="medium" @click="f.profile_photo = null">Retirer</ion-button>
      </template>
      <input ref="inputFichier" type="file" accept="image/*" hidden @change="choisirPhoto" />
    </div>

    <ion-input v-model="f.first_name" label="Prénom" label-placement="floating" fill="outline"
      maxlength="100" :readonly="lectureSeule" class="champ" />
    <ion-input v-model="f.last_name" label="Nom" label-placement="floating" fill="outline"
      maxlength="100" :readonly="lectureSeule" class="champ" />
    <ion-select v-model="f.gender" label="Genre" label-placement="floating" fill="outline"
      interface="popover" :disabled="lectureSeule" class="champ">
      <ion-select-option v-for="(libelle, valeur) in LIBELLE_GENRE" :key="valeur" :value="valeur">{{ libelle }}</ion-select-option>
    </ion-select>

    <ion-input v-model="f.birth_date" type="date" label="Date de naissance" label-placement="stacked" fill="outline"
      :readonly="lectureSeule" class="champ" />
    <ion-input v-model="f.birth_place" label="Lieu de naissance" label-placement="floating" fill="outline"
      maxlength="255" :readonly="lectureSeule" class="champ" />
    <ion-input v-model="f.death_date" type="date" label="Date de décès" label-placement="stacked" fill="outline"
      :readonly="lectureSeule" class="champ" />
    <ion-input v-model="f.death_place" label="Lieu de décès" label-placement="floating" fill="outline"
      maxlength="255" :readonly="lectureSeule" class="champ" />
    <ion-textarea v-model="f.biography" label="Biographie" label-placement="floating" fill="outline"
      :rows="6" maxlength="10000" :readonly="lectureSeule" class="champ" />

    <ion-note v-if="erreur" color="danger">{{ erreur }}</ion-note>

    <ion-button v-if="peutSupprimer" expand="block" color="danger" fill="outline" class="ion-margin-top" @click="supprimer">
      <ion-icon slot="start" :icon="trashOutline" />
      Supprimer cette personne
    </ion-button>
  </ion-content>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import {
  IonAvatar, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonNote,
  IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar, modalController,
} from '@ionic/vue';
import { personOutline, trashOutline } from 'ionicons/icons';
import { reduireImage } from '@/utils/image';
import { confirmer } from '@/utils/ui';
import { LIBELLE_GENRE, type DonneesPersonne, type Personne } from '@/types/famille';

const props = defineProps<{ personne: Personne | null; lectureSeule: boolean; peutSupprimer: boolean }>();

// Champs optionnels : chaîne vide dans le formulaire, null en base
const f = reactive({
  first_name: props.personne?.first_name ?? '',
  last_name: props.personne?.last_name ?? '',
  gender: props.personne?.gender ?? 'unknown',
  birth_date: props.personne?.birth_date ?? '',
  birth_place: props.personne?.birth_place ?? '',
  death_date: props.personne?.death_date ?? '',
  death_place: props.personne?.death_place ?? '',
  biography: props.personne?.biography ?? '',
  profile_photo: props.personne?.profile_photo ?? (null as string | null),
});
const erreur = ref('');
const inputFichier = ref<HTMLInputElement | null>(null);

async function choisirPhoto(e: Event) {
  const input = e.target as HTMLInputElement;
  const fichier = input.files?.[0];
  input.value = '';
  if (!fichier) return;
  try {
    f.profile_photo = await reduireImage(fichier, 256, 256, 0.8);
  } catch {
    erreur.value = "Cette image n'a pas pu être lue.";
  }
}

const ouNull = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);

function valider() {
  if (!f.first_name.trim() || !f.last_name.trim()) {
    erreur.value = 'Le prénom et le nom sont obligatoires.';
    return;
  }
  if (f.birth_date && f.death_date && f.death_date < f.birth_date) {
    erreur.value = 'La date de décès est antérieure à la date de naissance.';
    return;
  }
  const donnees: DonneesPersonne = {
    first_name: f.first_name.trim(),
    last_name: f.last_name.trim(),
    gender: f.gender,
    birth_date: ouNull(f.birth_date),
    birth_place: ouNull(f.birth_place),
    death_date: ouNull(f.death_date),
    death_place: ouNull(f.death_place),
    biography: ouNull(f.biography),
    profile_photo: f.profile_photo,
  };
  modalController.dismiss(donnees, 'confirm');
}

async function supprimer() {
  const nom = `${f.first_name} ${f.last_name}`.trim();
  if (await confirmer('Supprimer', `Supprimer définitivement ${nom} ?`, 'Supprimer')) {
    modalController.dismiss(null, 'delete');
  }
}
</script>

<style scoped>
.avatar { width: 96px; height: 96px; margin: 0 auto 4px; display: flex; align-items: center;
  justify-content: center; background: var(--ion-color-light); }
.avatar-vide { font-size: 48px; color: var(--ion-color-medium); }
.champ { margin-top: 16px; }
</style>
