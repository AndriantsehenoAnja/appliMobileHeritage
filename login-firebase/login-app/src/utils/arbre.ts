import type { Personne, Relation } from '@/types/famille';

export const nomComplet = (p: Personne) => `${p.first_name} ${p.last_name}`.trim();

export function anneesVie(p: Personne): string {
  const n = p.birth_date?.slice(0, 4);
  const d = p.death_date?.slice(0, 4);
  if (!n && !d) return '';
  return d ? `${n ?? '?'} – ${d}` : `${n}`;
}

export interface Liens {
  parents: Map<string, string[]>;
  enfants: Map<string, string[]>;
  conjoints: Map<string, string[]>;
}

function ajouter(m: Map<string, string[]>, cle: string, valeur: string) {
  const l = m.get(cle);
  if (l) { if (!l.includes(valeur)) l.push(valeur); } else m.set(cle, [valeur]);
}

export function indexer(relations: Relation[]): Liens {
  const liens: Liens = { parents: new Map(), enfants: new Map(), conjoints: new Map() };
  for (const r of relations) {
    if (r.relationship_type === 'parent') {
      ajouter(liens.enfants, r.person_id, r.related_person_id);
      ajouter(liens.parents, r.related_person_id, r.person_id);
    } else {
      ajouter(liens.conjoints, r.person_id, r.related_person_id);
      ajouter(liens.conjoints, r.related_person_id, r.person_id);
    }
  }
  return liens;
}

function parcourir(id: string, voisins: Map<string, string[]>): Set<string> {
  const vus = new Set<string>();
  const pile = [...(voisins.get(id) ?? [])];
  while (pile.length) {
    const x = pile.pop()!;
    if (vus.has(x)) continue;
    vus.add(x);
    pile.push(...(voisins.get(x) ?? []));
  }
  return vus;
}
export const ancetres = (id: string, l: Liens) => parcourir(id, l.parents);
export const descendants = (id: string, l: Liens) => parcourir(id, l.enfants);

/* ---------- Arbre descendant simple ---------- */
export interface Noeud {
  personne: Personne;
  conjoints: Personne[];
  enfants: Noeud[];
  /** true : déjà affichée ailleurs dans l'arbre, on ne la redéveloppe pas */
  repete: boolean;
}

const trier = (a: Personne, b: Personne) =>
  (a.birth_date ?? '9999').localeCompare(b.birth_date ?? '9999') || nomComplet(a).localeCompare(nomComplet(b));

export function construireArbre(personnes: Personne[], relations: Relation[]) {
  const parId = new Map(personnes.map((p) => [p.id, p]));
  const valides = relations.filter((r) => parId.has(r.person_id) && parId.has(r.related_person_id));
  const liens = indexer(valides);
  const affichees = new Set<string>();

  const lister = (ids: Iterable<string>) =>
    [...ids].map((i) => parId.get(i)).filter((p): p is Personne => !!p).sort(trier);

  function noeud(p: Personne, chemin: Set<string>): Noeud {
    const conjoints = lister(liens.conjoints.get(p.id) ?? []);
    const groupe = new Set([p.id, ...conjoints.map((c) => c.id)]);
    groupe.forEach((i) => affichees.add(i));
    const cheminSuite = new Set([...chemin, ...groupe]);

    const idsEnfants = new Set<string>();
    groupe.forEach((i) => (liens.enfants.get(i) ?? []).forEach((e) => idsEnfants.add(e)));

    const enfants = lister(idsEnfants).map((e): Noeud =>
      cheminSuite.has(e.id) || affichees.has(e.id)
        ? { personne: e, conjoints: [], enfants: [], repete: true }
        : noeud(e, cheminSuite),
    );
    return { personne: p, conjoints, enfants, repete: false };
  }

  const arbres: Noeud[] = [];
  const isoles: Personne[] = [];

  // 1) racines : personnes sans parent connu
  for (const p of [...personnes].sort(trier)) {
    if (affichees.has(p.id) || (liens.parents.get(p.id)?.length ?? 0) > 0) continue;
    if (!liens.enfants.has(p.id) && !liens.conjoints.has(p.id)) isoles.push(p);
    else arbres.push(noeud(p, new Set()));
  }
  // 2) filet de sécurité : personnes non atteintes (ex. données incohérentes)
  for (const p of [...personnes].sort(trier)) {
    if (!affichees.has(p.id) && !isoles.includes(p)) arbres.push(noeud(p, new Set()));
  }
  return { arbres, isoles };
}
