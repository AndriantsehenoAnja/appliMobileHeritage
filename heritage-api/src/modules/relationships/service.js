/*
 * Relations entre personnes (table person_relationships) :
 *   parent : person_id est le PARENT de related_person_id
 *   spouse : person_id et related_person_id sont CONJOINTS (stocké une seule fois, sens indifférent)
 */
const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { invalide, conflit, introuvable } = require('../../core/errors');
const personnes = require('../persons/service');

const TYPES = ['parent', 'spouse'];

// Graphe de l'espace, sous forme de Map id → [ids] (utilisé aussi par le module « tree »).
function graphe(familyId) {
  const parents = new Map();
  const enfants = new Map();
  const conjoints = new Map();
  const ajouter = (m, k, v) => (m.has(k) ? m.get(k).push(v) : m.set(k, [v]));

  for (const r of db.person_relationships.where((x) => x.family_id === familyId)) {
    if (r.relationship_type === 'parent') {
      ajouter(enfants, r.person_id, r.related_person_id);
      ajouter(parents, r.related_person_id, r.person_id);
    } else {
      ajouter(conjoints, r.person_id, r.related_person_id);
      ajouter(conjoints, r.related_person_id, r.person_id);
    }
  }
  return { parents, enfants, conjoints, de: (m, id) => m.get(id) || [] };
}

function descendants(g, id) {
  const vus = new Set();
  const pile = [id];
  while (pile.length) {
    for (const e of g.de(g.enfants, pile.pop())) {
      if (!vus.has(e)) { vus.add(e); pile.push(e); }
    }
  }
  return vus;
}

const enrichir = (r) => ({
  ...r,
  person: personnes.resume(db.persons.get(r.person_id)),
  related_person: personnes.resume(db.persons.get(r.related_person_id)),
});

function lister(familyId, { person_id, type } = {}) {
  return db.person_relationships
    .where((r) =>
      r.family_id === familyId &&
      (!type || r.relationship_type === type) &&
      (!person_id || r.person_id === Number(person_id) || r.related_person_id === Number(person_id))
    )
    .map(enrichir);
}

function creer(familyId, corps) {
  const d = new Validateur(corps)
    .entier('person_id', { requis: true })
    .entier('related_person_id', { requis: true })
    .choix('relationship_type', TYPES, { requis: true })
    .verifier();

  if (d.person_id === d.related_person_id) {
    throw invalide('Données invalides.', { related_person_id: 'Une personne ne peut pas être liée à elle-même.' });
  }
  const a = db.persons.first((p) => p.family_id === familyId && p.id === d.person_id);
  const b = db.persons.first((p) => p.family_id === familyId && p.id === d.related_person_id);
  if (!a) throw invalide('Données invalides.', { person_id: 'Personne introuvable dans cet espace.' });
  if (!b) throw invalide('Données invalides.', { related_person_id: 'Personne introuvable dans cet espace.' });

  const g = graphe(familyId);

  if (d.relationship_type === 'parent') {
    // a = parent, b = enfant
    if (g.de(g.parents, b.id).includes(a.id)) throw conflit('Cette relation parent/enfant existe déjà.');
    if (g.de(g.parents, a.id).includes(b.id)) throw conflit('La relation inverse existe déjà (le parent est déjà enfant de cette personne).');
    if (g.de(g.parents, b.id).length >= 2) throw conflit('Un enfant ne peut avoir que deux parents.');
    if (descendants(g, b.id).has(a.id)) throw conflit('Cette relation créerait une boucle généalogique.');
    if (g.de(g.conjoints, a.id).includes(b.id)) throw conflit('Deux conjoints ne peuvent pas être parent et enfant.');
    if (a.birth_date && b.birth_date && a.birth_date >= b.birth_date) {
      throw invalide('Données invalides.', { person_id: 'Le parent doit être né avant son enfant.' });
    }
  } else {
    if (g.de(g.conjoints, a.id).includes(b.id)) throw conflit('Ces deux personnes sont déjà conjointes.');
    if (g.de(g.parents, a.id).includes(b.id) || g.de(g.parents, b.id).includes(a.id)) {
      throw conflit('Un parent et son enfant ne peuvent pas être conjoints.');
    }
  }
  return enrichir(
    db.person_relationships.insert({
      family_id: familyId,
      person_id: a.id,
      related_person_id: b.id,
      relationship_type: d.relationship_type,
    })
  );
}

function trouver(familyId, id) {
  const r = db.person_relationships.first((x) => x.family_id === familyId && x.id === Number(id));
  if (!r) throw introuvable('Relation introuvable.');
  return r;
}

function supprimer(relation) {
  db.person_relationships.remove(relation.id);
}

// Proches d'une personne : parents, enfants, conjoints, frères et sœurs.
function proches(familyId, personId) {
  const p = personnes.trouver(familyId, personId);
  const g = graphe(familyId);
  const vers = (ids) => [...new Set(ids)].map((i) => personnes.resume(db.persons.get(i)));
  const parents = g.de(g.parents, p.id);
  const fratrie = parents.flatMap((x) => g.de(g.enfants, x)).filter((x) => x !== p.id);
  return {
    person: personnes.resume(p),
    parents: vers(parents),
    children: vers(g.de(g.enfants, p.id)),
    spouses: vers(g.de(g.conjoints, p.id)),
    siblings: vers(fratrie),
  };
}

module.exports = { graphe, lister, creer, trouver, supprimer, proches };
