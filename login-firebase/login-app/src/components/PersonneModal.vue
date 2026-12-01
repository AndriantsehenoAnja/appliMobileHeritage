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

    <!-- Relations : enregistrées immédiatement, indépendamment du bouton « Enregistrer » -->
    <div v-if="personne || peutRelations" class="relations">
      <h3>Relations</h3>
      <p v-if="!personne" class="vide">Facultatif : les liens seront créés à l'enregistrement.</p>
      <div v-for="g in groupes" :key="g.cle" class="groupe">
        <div class="groupe-entete">
          <span>{{ g.titre }}</span>
          <ion-button v-if="peutRelations" size="small" fill="clear" @click="g.ajouter()">
            <ion-icon slot="start" :icon="addOutline" />Ajouter
          </ion-button>
        </div>
        <p v-if="g.liste.length === 0" class="vide">Aucun(e).</p>
        <ion-chip v-for="x in g.liste" :key="x.relation.id" :disabled="occupe">
          <ion-label>{{ nomComplet(x.personne) }}</ion-label>
          <ion-icon v-if="peutRelations" :icon="closeCircle" @click="retirerRelation(x.relation, x.personne)" />
        </ion-chip>
      </div>
    </div>

    <ion-button v-if="peutSupprimer" expand="block" color="danger" fill="outline" class="ion-margin-top" @click="supprimer">
      <ion-icon slot="start" :icon="trashOutline" />
      Supprimer cette personne
    </ion-button>
  </ion-content>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import {
  alertController, IonAvatar, IonButton, IonButtons, IonChip, IonContent, IonHeader, IonIcon, IonInput,
  IonLabel, IonNote, IonSelect, IonSelectOption, IonTextarea, IonTitle, IonToolbar, modalController,
} from '@ionic/vue';
import { addOutline, closeCircle, personOutline, trashOutline } from 'ionicons/icons';
import { reduireImage } from '@/utils/image';
import { ancetres, anneesVie, descendants, indexer, nomComplet } from '@/utils/arbre';
import { ajouterRelation, listerRelations, supprimerRelation } from '@/services/relations';
import { confirmer, notifier } from '@/utils/ui';
import { LIBELLE_GENRE, type DonneesPersonne, type Personne, type Relation, type ResultatPersonne } from '@/types/famille';

const props = defineProps<{
  personne: Personne | null;
  lectureSeule: boolean;
  peutSupprimer: boolean;
  // relations
  personnes: Personne[];
  relations: Relation[];
  peutRelations: boolean;
  familyId: string;
  uid: string;
}>();

/* ---------- Relations ---------- */
// Nouvelle personne : liens « en attente » (identifiants temporaires, la personne n'a pas encore d'id)
const relationsLocales = ref<Relation[]>(props.personne ? props.relations : []);
const occupe = ref(false);
const parId = computed(() => new Map(props.personnes.map((p) => [p.id, p])));
const moi = computed(() => props.personne?.id ?? '');

type Lien = { relation: Relation; personne: Personne };
const liens = (filtre: (r: Relation) => string | null): Lien[] =>
  relationsLocales.value
    .map((r) => ({ relation: r, personne: parId.value.get(filtre(r) ?? '') }))
    .filter((x): x is Lien => !!x.personne);

const parents = computed(() => liens((r) => (r.relationship_type === 'parent' && r.related_person_id === moi.value ? r.person_id : null)));
const enfants = computed(() => liens((r) => (r.relationship_type === 'parent' && r.person_id === moi.value ? r.related_person_id : null)));
const conjoints = computed(() =>
  liens((r) => (r.relationship_type !== 'spouse' ? null
    : r.person_id === moi.value ? r.related_person_id
    : r.related_person_id === moi.value ? r.person_id : null)),
);

async function choisirPersonne(titre: string, candidats: Personne[]): Promise<string | null> {
  if (candidats.length === 0) {
    await notifier('Aucune personne disponible pour ce lien.', 'medium');
    return null;
  }
  const alerte = await alertController.create({
    header: titre,
    inputs: [...candidats]
      .sort((a, b) => nomComplet(a).localeCompare(nomComplet(b)))
      .map((c, i) => ({
        type: 'radio' as const,
        label: `${nomComplet(c)}${anneesVie(c) ? ` (${anneesVie(c)})` : ''}`,
        value: c.id,
        checked: i === 0,
      })),
    buttons: [{ text: 'Annuler', role: 'cancel' }, { text: 'Ajouter', role: 'confirm' }],
  });
  await alerte.present();
  const { role, data } = await alerte.onDidDismiss();
  return role === 'confirm' && typeof data?.values === 'string' ? data.values : null;
}

async function ajouterLien(type: 'parent' | 'spouse', a: string, b: string) {
  if (!props.personne) {
    relationsLocales.value = [...relationsLocales.value, {
      id: `tmp_${type}_${a}_${b}`, family_id: props.familyId, person_id: a, related_person_id: b,
      relationship_type: type, created_by: props.uid,
    }];
    return;
  }
  occupe.value = true;
  try {
    await ajouterRelation(props.familyId, props.uid, type, a, b);
    relationsLocales.value = await listerRelations(props.familyId);
  } catch (e) {
    console.error(e);
    await notifier("Impossible d'ajouter ce lien. Vérifiez vos droits.");
  } finally {
    occupe.value = false;
  }
}

const autres = () => props.personnes.filter((p) => p.id !== moi.value);

async function ajouterParent() {
  const l = indexer(relationsLocales.value);
  const dejaLa = new Set(parents.value.map((x) => x.personne.id));
  const desc = descendants(moi.value, l); // un descendant ne peut pas devenir parent (boucle)
  const id = await choisirPersonne('Ajouter un parent', autres().filter((p) => !dejaLa.has(p.id) && !desc.has(p.id)));
  if (id) await ajouterLien('parent', id, moi.value);
}
async function ajouterEnfant() {
  const l = indexer(relationsLocales.value);
  const dejaLa = new Set(enfants.value.map((x) => x.personne.id));
  const anc = ancetres(moi.value, l); // un ancêtre ne peut pas devenir enfant (boucle)
  const id = await choisirPersonne('Ajouter un enfant', autres().filter((p) => !dejaLa.has(p.id) && !anc.has(p.id)));
  if (id) await ajouterLien('parent', moi.value, id);
}
async function ajouterConjoint() {
  const dejaLa = new Set(conjoints.value.map((x) => x.personne.id));
  const id = await choisirPersonne('Ajouter un époux / une épouse', autres().filter((p) => !dejaLa.has(p.id)));
  if (id) await ajouterLien('spouse', moi.value, id);
}

async function retirerRelation(r: Relation, autre: Personne) {
  if (!props.personne) {
    relationsLocales.value = relationsLocales.value.filter((x) => x.id !== r.id);
    return;
  }
  if (!(await confirmer('Retirer le lien', `Retirer le lien avec ${nomComplet(autre)} ?`, 'Retirer'))) return;
  occupe.value = true;
  try {
    await supprimerRelation(r.id);
    relationsLocales.value = await listerRelations(props.familyId);
  } catch (e) {
    console.error(e);
    await notifier('Impossible de retirer ce lien.');
  } finally {
    occupe.value = false;
  }
}

const groupes = computed(() => [
  { cle: 'parents', titre: 'Parents', liste: parents.value, ajouter: ajouterParent },
  { cle: 'conjoints', titre: 'Époux / épouse', liste: conjoints.value, ajouter: ajouterConjoint },
  { cle: 'enfants', titre: 'Enfants', liste: enfants.value, ajouter: ajouterEnfant },
]);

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
  const liens = props.personne
    ? []
    : relationsLocales.value.map((r) => ({ type: r.relationship_type, a: r.person_id, b: r.related_person_id }));
  modalController.dismiss({ donnees, liens } satisfies ResultatPersonne, 'confirm');
}

async function supprimer() {
  const nom = `${f.first_name} ${f.last_name}`.trim();
  if (await confirmer('Supprimer', `Supprimer définitivement ${nom} ?`, 'Supprimer')) {
    modalController.dismiss(null, 'delete');
  }
}
</script>

<style scoped>
.relations { margin-top: 24px; }
.relations h3 { margin: 0 0 4px; }
.groupe { margin-bottom: 8px; }
.groupe-entete { display: flex; align-items: center; justify-content: space-between; font-weight: 600; }
.vide { margin: 0 0 4px; color: var(--ion-color-medium); font-size: 0.9rem; }
.avatar { width: 96px; height: 96px; margin: 0 auto 4px; display: flex; align-items: center;
  justify-content: center; background: var(--ion-color-light); }
.avatar-vide { font-size: 48px; color: var(--ion-color-medium); }
.champ { margin-top: 16px; }
</style>
