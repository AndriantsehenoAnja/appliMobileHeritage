const { authentifie, membre, exigerModification } = require('../../core/middleware');
const { ok, created, noContent } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');

module.exports = (router) => {
  const base = '/api/families/:familyId/albums';

  // GET /api/families/:familyId/albums
  router.get(base, authentifie, membre('reader'), (ctx) => ok(service.lister(ctx.family.id)));

  // GET /api/families/:familyId/albums/:id
  router.get(`${base}/:id`, authentifie, membre('reader'), (ctx) =>
    ok(service.enrichir(service.trouver(ctx.family.id, ctx.params.id)))
  );

  // POST /api/families/:familyId/albums   { name, description? }   (contributeur et +)
  router.post(base, authentifie, membre('contributor'), (ctx) => {
    const a = service.creer(ctx.family.id, ctx.user, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'album.created', 'album', a.id, `Album « ${a.name} » créé`);
    return created(a);
  });

  // PATCH /api/families/:familyId/albums/:id   { name?, description?, cover_photo_id? }
  router.patch(`${base}/:id`, authentifie, membre('contributor'), (ctx) => {
    const existant = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, existant.created_by);
    const a = service.modifier(existant, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'album.updated', 'album', a.id, `Album « ${a.name} » modifié`);
    return ok(a);
  });

  // DELETE /api/families/:familyId/albums/:id   (supprime aussi ses photos)
  router.delete(`${base}/:id`, authentifie, membre('contributor'), (ctx) => {
    const a = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, a.created_by);
    service.supprimer(a);
    activite.consigner(ctx.family.id, ctx.user.id, 'album.deleted', 'album', a.id, `Album « ${a.name} » supprimé`);
    return noContent();
  });
};
