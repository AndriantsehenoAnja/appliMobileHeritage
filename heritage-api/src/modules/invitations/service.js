const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { ROLES_ATTRIBUABLES } = require('../../core/permissions');
const { HttpError, interdit, introuvable, conflit } = require('../../core/errors');
const { jetonAleatoire } = require('../../core/security');
const { INVITATION_TTL_JOURS } = require('../../config');
const membres = require('../members/service');

// Passe en « expired » une invitation en attente dont la date est dépassée.
function rafraichir(inv) {
  if (inv.status === 'pending' && new Date(inv.expires_at) < new Date()) {
    db.family_invitations.update(inv.id, { status: 'expired' });
  }
  return inv;
}

function inviter(family, acteur, corps) {
  const d = new Validateur(corps)
    .email('email')
    .choix('role', ROLES_ATTRIBUABLES)
    .verifier();
  const role = d.role || 'reader';

  if (role === 'admin' && acteur.role !== 'owner') {
    throw interdit('Seul le propriétaire peut inviter un administrateur.');
  }
  const dejaMembre = db.users.first(
    (u) => u.email === d.email && db.family_members.first((m) => m.family_id === family.id && m.user_id === u.id)
  );
  if (dejaMembre) throw conflit('Cette personne est déjà membre de l’espace.');

  const enAttente = db.family_invitations
    .where((i) => i.family_id === family.id && i.email === d.email)
    .map(rafraichir)
    .find((i) => i.status === 'pending');
  if (enAttente) throw conflit('Une invitation est déjà en attente pour cet email.');

  const expiration = new Date(Date.now() + INVITATION_TTL_JOURS * 24 * 3600 * 1000);
  return db.family_invitations.insert({
    family_id: family.id,
    email: d.email,
    role,
    invited_by: acteur.user_id,
    token: jetonAleatoire(), // en production, ce jeton partirait dans un email
    status: 'pending',
    expires_at: expiration.toISOString(),
  });
}

function lister(familyId, { status } = {}) {
  return db.family_invitations
    .where((i) => i.family_id === familyId)
    .map(rafraichir)
    .filter((i) => !status || i.status === status)
    .sort((a, b) => b.id - a.id);
}

function annuler(familyId, invitationId) {
  const inv = db.family_invitations.first((i) => i.family_id === familyId && i.id === Number(invitationId));
  if (!inv) throw introuvable('Invitation introuvable.');
  rafraichir(inv);
  if (inv.status !== 'pending') throw conflit(`Invitation déjà ${inv.status}.`);
  return db.family_invitations.update(inv.id, { status: 'cancelled' });
}

// Invitations en attente adressées à l'email de l'utilisateur connecté.
function mesInvitations(user) {
  return db.family_invitations
    .where((i) => i.email === user.email)
    .map(rafraichir)
    .filter((i) => i.status === 'pending')
    .map((i) => {
      const f = db.families.get(i.family_id);
      const p = db.users.get(i.invited_by);
      return {
        id: i.id,
        token: i.token,
        role: i.role,
        expires_at: i.expires_at,
        family: f && { id: f.id, name: f.name },
        invited_by: p && { first_name: p.first_name, last_name: p.last_name },
      };
    });
}

function accepter(user, token) {
  const inv = db.family_invitations.first((i) => i.token === token);
  if (!inv) throw introuvable('Invitation introuvable.');
  rafraichir(inv);
  if (inv.status === 'expired') throw new HttpError(410, 'Cette invitation a expiré.');
  if (inv.status !== 'pending') throw conflit(`Cette invitation est déjà ${inv.status}.`);
  if (inv.email !== user.email) throw interdit('Cette invitation est destinée à une autre adresse email.');

  if (db.family_members.first((m) => m.family_id === inv.family_id && m.user_id === user.id)) {
    db.family_invitations.update(inv.id, { status: 'accepted' });
    throw conflit('Vous êtes déjà membre de cet espace.');
  }
  const membre = membres.ajouter(inv.family_id, user.id, inv.role);
  db.family_invitations.update(inv.id, { status: 'accepted' });
  return { invitation: inv, membre, family: db.families.get(inv.family_id) };
}

module.exports = { inviter, lister, annuler, mesInvitations, accepter };
