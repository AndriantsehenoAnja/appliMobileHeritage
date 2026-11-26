const { authentifie, membre, exigerModification } = require('../../core/middleware');
const { ok, created, noContent } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');

module.exports = (router) => {
  const base = '/api/families/:familyId/stories';

  // GET /api/families/:familyId/stories   ?q=recherche
  router.get(base, authentifie, membre('reader'), (ctx) => ok(service.lister(ctx.family.id, ctx.query)));

  // GET /api/families/:familyId/stories/:id   (contenu complet)
  router.get(`${base}/:id`, authentifie, membre('reader'), (ctx) =>
    ok(service.trouver(ctx.family.id, ctx.params.id))
  );

  // POST /api/families/:familyId/stories   { title, content, story_date?, cover_image? }   (contributeur et +)
  router.post(base, authentifie, membre('contributor'), (ctx) => {
    const s = service.creer(ctx.family.id, ctx.user, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'story.created', 'story', s.id, `Histoire « ${s.title} » publiée`);
    return created(s);
  });

  // PATCH /api/families/:familyId/stories/:id
  router.patch(`${base}/:id`, authentifie, membre('contributor'), (ctx) => {
    const existante = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, existante.created_by);
    const s = service.modifier(existante, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'story.updated', 'story', s.id, `Histoire « ${s.title} » modifiée`);
    return ok(s);
  });

  // DELETE /api/families/:familyId/stories/:id
  router.delete(`${base}/:id`, authentifie, membre('contributor'), (ctx) => {
    const s = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, s.created_by);
    service.supprimer(s);
    activite.consigner(ctx.family.id, ctx.user.id, 'story.deleted', 'story', s.id, `Histoire « ${s.title} » supprimée`);
    return noContent();
  });
};
