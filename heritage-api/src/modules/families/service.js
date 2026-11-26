const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const membres = require('../members/service');

function creer(user, corps) {
  const d = new Validateur(corps)
    .texte('name', { requis: true, max: 150 })
    .texte('description', { max: 5000 })
    .texte('cover_image', { max: 500 })
    .verifier();

  const family = db.families.insert({
    name: d.name,
    description: d.description ?? null,
    cover_image: d.cover_image ?? null,
    created_by: user.id,
  });
  membres.ajouter(family.id, user.id, 'owner'); // le créateur devient propriétaire
  return family;
}

// Espaces dont l'utilisateur est membre, avec son rôle.
function listerPour(user) {
  return db.family_members
    .where((m) => m.user_id === user.id)
    .map((m) => ({ ...detail(db.families.get(m.family_id)), role: m.role }));
}

function detail(family) {
  return {
    ...family,
    member_count: db.family_members.where((m) => m.family_id === family.id).length,
    person_count: db.persons.where((p) => p.family_id === family.id).length,
  };
}

function modifier(family, corps) {
  const d = new Validateur(corps, true)
    .texte('name', { requis: true, max: 150 })
    .texte('description', { max: 5000 })
    .texte('cover_image', { max: 500 })
    .verifier();
  return db.families.update(family.id, d);
}

// Suppression en cascade (équivalent des ON DELETE CASCADE du schéma SQL).
function supprimer(family) {
  const du = (r) => r.family_id === family.id;
  for (const t of ['family_members', 'family_invitations', 'person_relationships', 'photos', 'albums',
    'stories', 'persons', 'activity_logs']) {
    db[t].removeWhere(du);
  }
  db.families.remove(family.id);
}

module.exports = { creer, listerPour, detail, modifier, supprimer };
