/* Gardes de routes : authentification puis appartenance à un espace familial. */
const { db } = require('./db');
const { HttpError, interdit, introuvable } = require('./errors');
const { lireJeton } = require('./security');
const { aAuMoins, peutModifier } = require('./permissions');

// Exige un jeton « Authorization: Bearer ... » valide → ctx.user
async function authentifie(ctx) {
  const entete = ctx.req.headers.authorization || '';
  const [type, jeton] = entete.split(' ');
  const userId = type === 'Bearer' ? lireJeton(jeton) : null;
  const user = userId ? db.users.get(userId) : null;
  if (!user) throw new HttpError(401, 'Authentification requise.');
  ctx.user = user;
}

// Exige d'être membre de :familyId avec au moins le rôle donné → ctx.family, ctx.member
const membre = (roleMin = 'reader') => async (ctx) => {
  const family = db.families.get(ctx.params.familyId);
  const member = family && db.family_members.first((m) => m.family_id === family.id && m.user_id === ctx.user.id);
  if (!member) throw introuvable('Espace familial introuvable.');
  if (!aAuMoins(member.role, roleMin)) throw interdit(`Cette action nécessite le rôle « ${roleMin} » ou supérieur.`);
  ctx.family = family;
  ctx.member = member;
};

// À appeler dans un gestionnaire : refuse si le membre ne peut pas toucher à ce contenu.
function exigerModification(ctx, auteurId) {
  if (!peutModifier(ctx.member, auteurId)) {
    throw interdit('Vous ne pouvez modifier que vos propres contenus (rôle éditeur requis sinon).');
  }
}

module.exports = { authentifie, membre, exigerModification };
