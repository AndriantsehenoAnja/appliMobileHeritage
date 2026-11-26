const { authentifie, membre } = require('../../core/middleware');
const { ok, noContent } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');
const { db } = require('../../core/db');

module.exports = (router) => {
  const base = '/api/families/:familyId/members';

  // GET /api/families/:familyId/members
  router.get(base, authentifie, membre('reader'), (ctx) => ok(service.lister(ctx.family.id)));

  // PATCH /api/families/:familyId/members/:memberId   { role }       (admin)
  router.patch(`${base}/:memberId`, authentifie, membre('admin'), (ctx) => {
    const m = service.changerRole(ctx.family.id, ctx.member, ctx.params.memberId, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'member.role_changed', 'member', m.id,
      `${m.first_name} ${m.last_name} est maintenant « ${m.role} »`);
    return ok(m);
  });

  // DELETE /api/families/:familyId/members/:memberId   (admin, ou soi-même pour quitter l'espace)
  router.delete(`${base}/:memberId`, authentifie, membre('reader'), (ctx) => {
    const { cible, userId } = service.retirer(ctx.family.id, ctx.member, ctx.params.memberId);
    const u = db.users.get(userId);
    const quitte = userId === ctx.user.id;
    activite.consigner(ctx.family.id, ctx.user.id, quitte ? 'member.left' : 'member.removed', 'member', cible.id,
      `${u.first_name} ${u.last_name} ${quitte ? 'a quitté' : 'a été retiré(e) de'} l'espace`);
    return noContent();
  });
};
