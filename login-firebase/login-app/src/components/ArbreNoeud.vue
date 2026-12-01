<template>
  <li class="noeud">
    <div class="ligne">
      <button class="chip" :class="{ repete: noeud.repete }" @click="emit('ouvrir', noeud.personne)">
        <span class="pastille" :class="noeud.personne.gender">
          <img v-if="noeud.personne.profile_photo" :src="noeud.personne.profile_photo" alt="" />
          <template v-else>{{ initiales(noeud.personne) }}</template>
        </span>
        <span class="texte">
          <strong>{{ nomComplet(noeud.personne) }}</strong>
          <small>{{ noeud.repete ? '↻ voir plus haut' : anneesVie(noeud.personne) }}</small>
        </span>
      </button>

      <template v-for="c in noeud.conjoints" :key="c.id">
        <span class="lien" title="Conjoint(e)">⚭</span>
        <button class="chip" @click="emit('ouvrir', c)">
          <span class="pastille" :class="c.gender">
            <img v-if="c.profile_photo" :src="c.profile_photo" alt="" />
            <template v-else>{{ initiales(c) }}</template>
          </span>
          <span class="texte">
            <strong>{{ nomComplet(c) }}</strong>
            <small>{{ anneesVie(c) }}</small>
          </span>
        </button>
      </template>
    </div>

    <ul v-if="noeud.enfants.length" class="enfants">
      <ArbreNoeud v-for="e in noeud.enfants" :key="e.personne.id" :noeud="e" @ouvrir="emit('ouvrir', $event)" />
    </ul>
  </li>
</template>

<script setup lang="ts">
import type { Noeud } from '@/utils/arbre';
import { anneesVie, nomComplet } from '@/utils/arbre';
import type { Personne } from '@/types/famille';

defineProps<{ noeud: Noeud }>();
const emit = defineEmits<{ (e: 'ouvrir', p: Personne): void }>();

const initiales = (p: Personne) => `${p.first_name[0] ?? ''}${p.last_name[0] ?? ''}`.toUpperCase();
</script>

<style scoped>
.noeud { list-style: none; margin: 6px 0; }
.ligne { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.lien { color: var(--ion-color-medium); font-size: 1.1rem; }
.enfants { margin: 4px 0 4px 18px; padding: 0 0 0 14px; border-left: 2px solid var(--ion-color-light-shade); }
.chip {
  display: inline-flex; align-items: center; gap: 8px; padding: 4px 12px 4px 4px;
  border: 1px solid var(--ion-color-light-shade); border-radius: 999px; cursor: pointer;
  background: var(--ion-item-background, var(--ion-background-color)); color: var(--ion-text-color); text-align: left;
}
.chip.repete { opacity: 0.6; font-style: italic; }
.texte { display: flex; flex-direction: column; line-height: 1.2; }
.texte small { color: var(--ion-color-medium); }
.pastille {
  width: 34px; height: 34px; border-radius: 50%; overflow: hidden; flex: none;
  display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 600;
  background: var(--ion-color-medium-tint); color: #fff;
}
.pastille.male { background: #3880ff; }
.pastille.female { background: #d9558f; }
.pastille img { width: 100%; height: 100%; object-fit: cover; }
</style>
