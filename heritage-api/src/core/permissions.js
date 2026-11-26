/*
 * Rôles, du plus faible au plus fort :
 *   reader       lit tout l'espace
 *   contributor  + ajoute des personnes, relations, albums, photos, histoires ; modifie/supprime SES contenus
 *   editor       + modifie/supprime tous les contenus
 *   admin        + gère les membres, les invitations et les infos de l'espace
 *   owner        + supprime l'espace, nomme/retire les admins (créateur de l'espace)
 */
const ROLES = ['reader', 'contributor', 'editor', 'admin', 'owner'];
const ROLES_ATTRIBUABLES = ['admin', 'editor', 'contributor', 'reader']; // « owner » ne s'attribue pas

const rang = (role) => ROLES.indexOf(role);
const aAuMoins = (role, minimum) => rang(role) >= rang(minimum);

// Le membre peut-il modifier/supprimer un contenu créé par `auteurId` ?
function peutModifier(membre, auteurId) {
  return aAuMoins(membre.role, 'editor') || (membre.role === 'contributor' && auteurId === membre.user_id);
}

module.exports = { ROLES, ROLES_ATTRIBUABLES, rang, aAuMoins, peutModifier };
