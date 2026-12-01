<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Personnes</ion-title>
      </ion-toolbar>
      <ion-toolbar v-if="familleActive" color="primary">
        <ion-searchbar v-model="recherche" placeholder="Rechercher un nom" :debounce="150" />
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="rafraichir">
        <ion-refresher-content />
      </ion-refresher>

      <div v-if="!familleActive" class="vide ion-text-center ion-padding">
        <ion-icon :icon="homeOutline" />
        <h2>Aucun espace sélectionné</h2>
        <p>Créez ou rejoignez un espace familial pour ajouter des personnes.</p>
        <ion-button router-link="/tabs/famille">Aller à l'espace familial</ion-button>
      </div>

      <template v-else>
        <ion-spinner v-if="chargement" name="dots" class="spinner" />

        <ion-list v-else-if="filtrees.length > 0">
          <ion-item v-for="p in filtrees" :key="p.id" button detail @click="ouvrir(p)">
            <ion-avatar slot="start">
              <img v-if="p.profile_photo" :src="p.profile_photo" alt="" />
              <ion-icon v-else :icon="personOutline" class="avatar-vide" />
            </ion-avatar>
            <ion-label>
              <h2>{{ p.first_name }} {{ p.last_name }}</h2>
              <p>{{ resume(p) }}</p>
            </ion-label>
          </ion-item>
        </ion-list>

        <div v-else class="vide ion-text-center ion-padding">
          <ion-icon :icon="peopleOutline" />
          <h2>{{ recherche ? 'Aucun résultat' : 'Aucune personne' }}</h2>
          <p v-if="!recherche && peut.ajouterPersonne(monRole)">Ajoutez la première avec le bouton +.</p>
        </div>
      </template>

      <ion-fab v-if="familleActive && peut.ajouterPersonne(monRole)" slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button @click="ouvrir(null)"><ion-icon :icon="addOutline" /></ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  IonAvatar, IonButton, IonContent, IonFab, IonFabButton, IonHeader, IonIcon, IonItem, IonLabel,
  IonList, IonPage, IonRefresher, IonRefresherContent, IonSearchbar, IonSpinner, IonTitle, IonToolbar,
  modalController, onIonViewWillEnter,
} from '@ionic/vue';
import { addOutline, homeOutline, peopleOutline, personOutline } from 'ionicons/icons';
import PersonneModal from '@/components/PersonneModal.vue';
import { useAuth } from '@/composables/useAuth';
import { useFamille } from '@/composables/useFamille';
import { creerPersonne, listerPersonnes, modifierPersonne, supprimerPersonne } from '@/services/personnes';
import { peut, type DonneesPersonne, type Personne } from '@/types/famille';
import { notifier } from '@/utils/ui';

const { utilisateur } = useAuth();
const { familleActive, familleActiveId, monRole } = useFamille();

const personnes = ref<Personne[]>([]);
const chargement = ref(false);
const recherche = ref('');

async function charger() {
  const id = familleActiveId.value;
  if (!id || !familleActive.value) {
    personnes.value = [];
    return;
  }
  chargement.value = true;
  try {
    personnes.value = await listerPersonnes(id);
  } catch (e) {
    console.error(e);
    await notifier('Impossible de charger les personnes.');
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(charger);
watch(familleActiveId, charger);

async function rafraichir(ev: CustomEvent) {
  await charger();
  (ev.target as HTMLIonRefresherElement).complete();
}

const filtrees = computed(() => {
  const q = recherche.value.trim().toLowerCase();
  if (!q) return personnes.value;
  return personnes.value.filter((p) => `${p.first_name} ${p.last_name}`.toLowerCase().includes(q));
});

function resume(p: Personne): string {
  const n = p.birth_date?.slice(0, 4);
  const d = p.death_date?.slice(0, 4);
  if (!n && !d) return p.birth_place ?? '';
  return `${n ?? '?'}${d ? ` – ${d}` : ''}${p.birth_place ? ` · ${p.birth_place}` : ''}`;
}

async function ouvrir(personne: Personne | null) {
  const u = utilisateur.value;
  const fid = familleActiveId.value;
  if (!u || !fid) return;
  const peutModifier = personne ? peut.modifierPersonne(monRole.value, personne.created_by, u.uid) : true;

  const modal = await modalController.create({
    component: PersonneModal,
    componentProps: { personne, lectureSeule: !peutModifier, peutSupprimer: !!personne && peutModifier },
  });
  await modal.present();
  const { data, role } = await modal.onWillDismiss<DonneesPersonne | null>();

  try {
    if (role === 'confirm' && data) {
      if (personne) await modifierPersonne(personne.id, data);
      else await creerPersonne(fid, u.uid, data);
      await notifier(personne ? 'Personne modifiée.' : 'Personne ajoutée.', 'success');
    } else if (role === 'delete' && personne) {
      await supprimerPersonne(personne.id);
      await notifier('Personne supprimée.', 'medium');
    } else {
      return;
    }
    await charger();
  } catch (e) {
    console.error(e);
    await notifier("L'opération a échoué. Vérifiez vos droits et votre connexion.");
  }
}
</script>

<style scoped>
.vide { color: var(--ion-color-medium); margin-top: 32px; }
.vide ion-icon { font-size: 64px; }
.spinner { display: block; margin: 40px auto; }
.avatar-vide { font-size: 28px; color: var(--ion-color-medium); width: 100%; height: 100%; }
ion-avatar { background: var(--ion-color-light); display: flex; align-items: center; justify-content: center; }
</style>
