<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Personnes</ion-title>
      </ion-toolbar>
      <ion-toolbar v-if="familleActive">
        <ion-segment v-model="vue" mode="ios">
          <ion-segment-button value="liste"><ion-label>Liste</ion-label></ion-segment-button>
          <ion-segment-button value="arbre"><ion-label>Arbre</ion-label></ion-segment-button>
        </ion-segment>
      </ion-toolbar>
      <ion-toolbar v-if="familleActive && vue === 'liste'">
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

        <!-- Vue liste -->
        <template v-else-if="vue === 'liste'">
          <ion-list v-if="filtrees.length > 0">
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

        <!-- Vue arbre -->
        <div v-else class="arbre-conteneur ion-padding">
          <div v-if="personnes.length === 0" class="vide ion-text-center">
            <ion-icon :icon="gitNetworkOutline" />
            <h2>Arbre vide</h2>
            <p>Ajoutez des personnes puis reliez-les (parents, conjoints) depuis leur fiche.</p>
          </div>
          <template v-else>
            <p v-if="arbre.arbres.length === 0" class="aide">
              Aucun lien pour l'instant. Ouvrez une fiche et ajoutez ses parents, enfants ou conjoints.
            </p>
            <ul class="arbre">
              <ArbreNoeud v-for="n in arbre.arbres" :key="n.personne.id" :noeud="n" @ouvrir="ouvrir" />
            </ul>

            <div v-if="arbre.isoles.length > 0" class="isoles">
              <h3>Sans lien familial</h3>
              <ion-chip v-for="p in arbre.isoles" :key="p.id" @click="ouvrir(p)">
                <ion-label>{{ nomComplet(p) }}</ion-label>
              </ion-chip>
            </div>
          </template>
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
  IonAvatar, IonButton, IonChip, IonContent, IonFab, IonFabButton, IonHeader, IonIcon, IonItem, IonLabel,
  IonList, IonPage, IonRefresher, IonRefresherContent, IonSearchbar, IonSegment, IonSegmentButton,
  IonSpinner, IonTitle, IonToolbar, modalController, onIonViewWillEnter,
} from '@ionic/vue';
import { addOutline, gitNetworkOutline, homeOutline, peopleOutline, personOutline } from 'ionicons/icons';
import ArbreNoeud from '@/components/ArbreNoeud.vue';
import PersonneModal from '@/components/PersonneModal.vue';
import { useAuth } from '@/composables/useAuth';
import { useFamille } from '@/composables/useFamille';
import { creerPersonne, listerPersonnes, modifierPersonne, supprimerPersonne } from '@/services/personnes';
import { ajouterRelation, listerRelations } from '@/services/relations';
import { peut, type Personne, type Relation, type ResultatPersonne } from '@/types/famille';
import { construireArbre, nomComplet } from '@/utils/arbre';
import { notifier } from '@/utils/ui';

const { utilisateur } = useAuth();
const { familleActive, familleActiveId, monRole } = useFamille();

const personnes = ref<Personne[]>([]);
const relations = ref<Relation[]>([]);
const chargement = ref(false);
const recherche = ref('');
const vue = ref<'liste' | 'arbre'>('liste');

const arbre = computed(() => construireArbre(personnes.value, relations.value));

async function charger(silencieux = false) {
  const id = familleActiveId.value;
  if (!id || !familleActive.value) {
    personnes.value = [];
    relations.value = [];
    return;
  }
  if (!silencieux) chargement.value = true;
  try {
    [personnes.value, relations.value] = await Promise.all([listerPersonnes(id), listerRelations(id)]);
  } catch (e) {
    console.error(e);
    await notifier('Impossible de charger les personnes.');
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(() => charger());
watch(familleActiveId, () => charger());

async function rafraichir(ev: CustomEvent) {
  await charger(true);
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
    componentProps: {
      personne,
      lectureSeule: !peutModifier,
      peutSupprimer: !!personne && peutModifier,
      personnes: personnes.value,
      relations: relations.value,
      peutRelations: peut.gererRelations(monRole.value),
      familyId: fid,
      uid: u.uid,
    },
  });
  await modal.present();
  const { data, role } = await modal.onWillDismiss<ResultatPersonne | null>();

  try {
    if (role === 'confirm' && data) {
      if (personne) {
        await modifierPersonne(personne.id, data.donnees);
        await notifier('Personne modifiée.', 'success');
      } else {
        const id = await creerPersonne(fid, u.uid, data.donnees);
        // liens choisis dans le formulaire : l'identifiant vide désigne la nouvelle personne
        try {
          for (const l of data.liens) await ajouterRelation(fid, u.uid, l.type, l.a || id, l.b || id);
          await notifier('Personne ajoutée.', 'success');
        } catch (e) {
          console.error(e);
          await notifier("Personne ajoutée, mais certains liens n'ont pas pu être créés. Ajoutez-les depuis sa fiche.");
        }
      }
    } else if (role === 'delete' && personne) {
      const liees = relations.value
        .filter((r) => r.person_id === personne.id || r.related_person_id === personne.id)
        .map((r) => r.id);
      await supprimerPersonne(personne.id, liees);
      await notifier('Personne supprimée.', 'medium');
    }
  } catch (e) {
    console.error(e);
    await notifier("L'opération a échoué. Vérifiez vos droits et votre connexion.");
  }
  // On recharge toujours : les relations ont pu changer dans la fiche
  await charger(true);
}
</script>

<style scoped>
.vide { color: var(--ion-color-medium); margin-top: 32px; }
.vide ion-icon { font-size: 64px; }
.spinner { display: block; margin: 40px auto; }
.avatar-vide { font-size: 28px; color: var(--ion-color-medium); width: 100%; height: 100%; }
ion-avatar { background: var(--ion-color-light); display: flex; align-items: center; justify-content: center; }
.arbre-conteneur { overflow-x: auto; padding-bottom: 96px; }
.arbre { margin: 0; padding: 0; min-width: max-content; }
.aide { color: var(--ion-color-medium); }
.isoles { margin-top: 24px; }
.isoles h3 { margin: 0 0 8px; font-size: 1rem; color: var(--ion-color-medium); }
</style>
