const { authentifie, membre } = require('../../core/middleware');
const { ok, created, noContent } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');

module.exports = (router) => {
  // POST /api/families   { name, description?, cover_image? }   → l'auteur devient « owner »
  router.post('/api/families', authentifie, (ctx) => {
    const family = service.creer(ctx.user, ctx.body);
    activite.consigner(family.id, ctx.user.id, 'family.created', 'family', family.id, `Espace « ${family.name} » créé`);
    return created({ ...service.detail(family), role: 'owner' });
  });

  // GET /api/families          (mes espaces)
  router.get('/api/families', authentifie, (ctx) => ok(service.listerPour(ctx.user)));

  // GET /api/families/:familyId
  router.get('/api/families/:familyId', authentifie, membre('reader'), (ctx) =>
    ok({ ...service.detail(ctx.family), role: ctx.member.role })
  );

  // PATCH /api/families/:familyId   { name?, description?, cover_image? }   (admin)
  router.patch('/api/families/:familyId', authentifie, membre('admin'), (ctx) => {
    const family = service.modifier(ctx.family, ctx.body);
    activite.consigner(family.id, ctx.user.id, 'family.updated', 'family', family.id, "Informations de l'espace modifiées");
    return ok({ ...service.detail(family), role: ctx.member.role });
  });

  // DELETE /api/families/:familyId   (owner) — supprime tout le contenu
  router.delete('/api/families/:familyId', authentifie, membre('owner'), (ctx) => {
    service.supprimer(ctx.family);
    return noContent();
  });
};
