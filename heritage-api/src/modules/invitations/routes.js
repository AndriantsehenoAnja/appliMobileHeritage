const { authentifie, membre } = require('../../core/middleware');
const { ok, created } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');

module.exports = (router) => {
  const base = '/api/families/:familyId/invitations';

  // --- côté espace (administrateurs) ---------------------------------
  // POST /api/families/:familyId/invitations   { email, role? = "reader" }
  router.post(base, authentifie, membre('admin'), (ctx) => {
    const inv = service.inviter(ctx.family, ctx.member, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'invitation.sent', 'invitation', inv.id,
      `Invitation envoyée à ${inv.email} (${inv.role})`);
    return created(inv);
  });

  // GET /api/families/:familyId/invitations   ?status=pending
  router.get(base, authentifie, membre('admin'), (ctx) => ok(service.lister(ctx.family.id, ctx.query)));

  // DELETE /api/families/:familyId/invitations/:id   → statut « cancelled »
  router.delete(`${base}/:id`, authentifie, membre('admin'), (ctx) => {
    const inv = service.annuler(ctx.family.id, ctx.params.id);
    activite.consigner(ctx.family.id, ctx.user.id, 'invitation.cancelled', 'invitation', inv.id,
      `Invitation à ${inv.email} annulée`);
    return ok(inv);
  });

  // --- côté invité (utilisateur connecté) -----------------------------
  // GET /api/invitations/mine
  router.get('/api/invitations/mine', authentifie, (ctx) => ok(service.mesInvitations(ctx.user)));

  // POST /api/invitations/:token/accept
  router.post('/api/invitations/:token/accept', authentifie, (ctx) => {
    const { invitation, membre: m, family } = service.accepter(ctx.user, ctx.params.token);
    activite.consigner(family.id, ctx.user.id, 'member.joined', 'member', m.id,
      `${ctx.user.first_name} ${ctx.user.last_name} a rejoint l'espace (${m.role})`);
    return ok({ family: { id: family.id, name: family.name }, role: m.role, invitation_id: invitation.id });
  });
};
