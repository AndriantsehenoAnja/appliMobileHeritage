const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { ROLES_ATTRIBUABLES } = require('../../core/permissions');
const { interdit, introuvable, conflit } = require('../../core/errors');

const avecUtilisateur = (m) => {
  const u = db.users.get(m.user_id);
  return {
    id: m.id,
    user_id: m.user_id,
    role: m.role,
    joined_at: m.created_at,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    profile_photo: u.profile_photo,
  };
};

// Ajoute un utilisateur à un espace (création d'espace, acceptation d'invitation).
function ajouter(familyId, userId, role) {
  return db.family_members.insert({ family_id: familyId, user_id: userId, role });
}

function lister(familyId) {
  return db.family_members.where((m) => m.family_id === familyId).map(avecUtilisateur);
}

function trouver(familyId, memberId) {
  const m = db.family_members.first((x) => x.family_id === familyId && x.id === Number(memberId));
  if (!m) throw introuvable('Membre introuvable.');
  return m;
}

// `acteur` = membre qui fait la demande
function changerRole(familyId, acteur, memberId, corps) {
  const { role } = new Validateur(corps).choix('role', ROLES_ATTRIBUABLES, { requis: true }).verifier();
  const cible = trouver(familyId, memberId);

  if (cible.role === 'owner') throw interdit('Le rôle du propriétaire ne peut pas être modifié.');
  if (cible.id === acteur.id) throw interdit('Vous ne pouvez pas modifier votre propre rôle.');
  if (acteur.role !== 'owner' && (cible.role === 'admin' || role === 'admin')) {
    throw interdit('Seul le propriétaire peut nommer ou rétrograder un administrateur.');
  }
  return avecUtilisateur(db.family_members.update(cible.id, { role }));
}

// Retire un membre, ou permet de quitter l'espace (cible = soi-même).
function retirer(familyId, acteur, memberId) {
  const cible = trouver(familyId, memberId);
  if (cible.role === 'owner') {
    throw conflit("Le propriétaire ne peut pas quitter l'espace : supprimez l'espace à la place.");
  }
  if (cible.id !== acteur.id) {
    if (acteur.role !== 'admin' && acteur.role !== 'owner') throw interdit('Rôle administrateur requis.');
    if (cible.role === 'admin' && acteur.role !== 'owner') {
      throw interdit('Seul le propriétaire peut retirer un administrateur.');
    }
  }
  db.family_members.remove(cible.id);
  return { cible, userId: cible.user_id };
}

module.exports = { ajouter, lister, trouver, changerRole, retirer, avecUtilisateur };
