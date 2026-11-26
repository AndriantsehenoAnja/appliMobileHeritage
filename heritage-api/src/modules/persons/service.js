const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { invalide, introuvable } = require('../../core/errors');
const { normaliser } = require('../../core/utils');

const GENRES = ['male', 'female', 'other', 'unknown'];

const valider = (corps, partiel) =>
  new Validateur(corps, partiel)
    .texte('first_name', { requis: true, max: 100 })
    .texte('last_name', { requis: true, max: 100 })
    .choix('gender', GENRES)
    .date('birth_date')
    .texte('birth_place', { max: 255 })
    .date('death_date')
    .texte('death_place', { max: 255 })
    .texte('biography', { max: 20000 })
    .texte('profile_photo', { max: 500 })
    .verifier();

function verifierDates(p) {
  if (p.birth_date && p.death_date && p.death_date < p.birth_date) {
    throw invalide('Données invalides.', { death_date: 'La date de décès ne peut pas précéder la naissance.' });
  }
}

// Version courte d'une personne (arbre, relations)
const resume = (p) => ({
  id: p.id,
  first_name: p.first_name,
  last_name: p.last_name,
  gender: p.gender,
  birth_date: p.birth_date,
  death_date: p.death_date,
  profile_photo: p.profile_photo,
});

function trouver(familyId, id) {
  const p = db.persons.first((x) => x.family_id === familyId && x.id === Number(id));
  if (!p) throw introuvable('Personne introuvable.');
  return p;
}

// ?q=texte  ?gender=female  ?alive=true|false
function lister(familyId, { q, gender, alive } = {}) {
  const terme = normaliser(q);
  return db.persons
    .where((p) => {
      if (p.family_id !== familyId) return false;
      if (gender && p.gender !== gender) return false;
      if (alive === 'true' && p.death_date) return false;
      if (alive === 'false' && !p.death_date) return false;
      if (terme && !normaliser(`${p.first_name} ${p.last_name} ${p.birth_place || ''}`).includes(terme)) return false;
      return true;
    })
    .sort((a, b) => a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name));
}

function creer(familyId, user, corps) {
  const d = valider(corps, false);
  const p = {
    gender: 'unknown',
    birth_date: null, birth_place: null, death_date: null, death_place: null,
    biography: null, profile_photo: null,
    ...d,
  };
  verifierDates(p);
  return db.persons.insert({ family_id: familyId, ...p, created_by: user.id });
}

function modifier(person, corps) {
  const d = valider(corps, true);
  verifierDates({ ...person, ...d });
  return db.persons.update(person.id, d);
}

// Supprime aussi ses relations (ON DELETE CASCADE).
function supprimer(person) {
  db.person_relationships.removeWhere((r) => r.person_id === person.id || r.related_person_id === person.id);
  db.persons.remove(person.id);
}

module.exports = { lister, trouver, creer, modifier, supprimer, resume };
