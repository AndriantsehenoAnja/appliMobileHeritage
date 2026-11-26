/*
 * Affichage simple de l'arbre : structure imbriquée prête à être dessinée.
 *
 *   sans paramètre : { roots: [noeud, ...] }   → toutes les lignées, à partir des personnes sans parents
 *   ?root=ID       : { root: noeud, ancestors }  → descendants de ID + ses ancêtres
 *   ?depth=N       : limite la profondeur (défaut 10, max 30)
 *
 *   noeud = { person, spouses: [person], children: [noeud], hidden_children? }
 */
const { db } = require('../../core/db');
const { introuvable } = require('../../core/errors');
const personnes = require('../persons/service');
const { graphe } = require('../relationships/service');

const parNaissance = (a, b) => (a.birth_date || '9999').localeCompare(b.birth_date || '9999') || a.id - b.id;

function construire(familyId, { root, depth } = {}) {
  const g = graphe(familyId);
  const toutes = db.persons.where((p) => p.family_id === familyId);
  const index = new Map(toutes.map((p) => [p.id, p]));
  const profondeurMax = Math.min(Math.max(parseInt(depth, 10) || 10, 1), 30);
  const vus = new Set(); // une personne n'apparaît qu'une fois comme « tête » de noeud

  function noeud(id, niveau) {
    vus.add(id);
    const conjoints = g.de(g.conjoints, id).map((c) => index.get(c)).filter(Boolean);
    // Un conjoint sans parents est rattaché à ce noeud : il ne doit pas devenir une racine à part.
    for (const c of conjoints) if (!g.de(g.parents, c.id).length) vus.add(c.id);

    const idsEnfants = [...new Set([id, ...conjoints.map((c) => c.id)].flatMap((x) => g.de(g.enfants, x)))]
      .map((e) => index.get(e))
      .filter(Boolean)
      .sort(parNaissance);

    const resultat = { person: personnes.resume(index.get(id)), spouses: conjoints.map(personnes.resume), children: [] };
    if (niveau >= profondeurMax) {
      if (idsEnfants.length) resultat.hidden_children = idsEnfants.length;
      return resultat;
    }
    for (const e of idsEnfants) if (!vus.has(e.id)) resultat.children.push(noeud(e.id, niveau + 1));
    return resultat;
  }

  function ancetres(id, niveau) {
    const p = personnes.resume(index.get(id));
    if (niveau >= profondeurMax) return { person: p, parents: [] };
    return { person: p, parents: g.de(g.parents, id).filter((x) => index.has(x)).map((x) => ancetres(x, niveau + 1)) };
  }

  if (root !== undefined) {
    const racine = index.get(Number(root));
    if (!racine) throw introuvable('Personne racine introuvable.');
    return { total_persons: toutes.length, root: noeud(racine.id, 0), ancestors: ancetres(racine.id, 0).parents };
  }

  const roots = [];
  for (const p of toutes.filter((x) => !g.de(g.parents, x.id).length).sort(parNaissance)) {
    if (!vus.has(p.id)) roots.push(noeud(p.id, 0));
  }
  return { total_persons: toutes.length, roots };
}

module.exports = { construire };
