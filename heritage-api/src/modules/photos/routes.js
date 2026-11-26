const { authentifie, membre, exigerModification } = require('../../core/middleware');
const { ok, created, noContent } = require('../../core/http');
const activite = require('../activity/service');
const albums = require('../albums/service');
const service = require('./service');

module.exports = (router) => {
  const base = '/api/families/:familyId';

  // GET /api/families/:familyId/albums/:albumId/photos
  router.get(`${base}/albums/:albumId/photos`, authentifie, membre('reader'), (ctx) =>
    ok(service.lister(albums.trouver(ctx.family.id, ctx.params.albumId)))
  );

  // POST /api/families/:familyId/albums/:albumId/photos   (contributeur et +)
  //   { file_path, title?, description?, taken_at? }
  router.post(`${base}/albums/:albumId/photos`, authentifie, membre('contributor'), (ctx) => {
    const album = albums.trouver(ctx.family.id, ctx.params.albumId);
    const p = service.ajouter(album, ctx.user, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'photo.added', 'photo', p.id,
      `Photo ajoutée à l'album « ${album.name} »${p.title ? ` : ${p.title}` : ''}`);
    return created(p);
  });

  // GET /api/families/:familyId/photos/:id
  router.get(`${base}/photos/:id`, authentifie, membre('reader'), (ctx) =>
    ok(service.trouver(ctx.family.id, ctx.params.id))
  );

  // PATCH /api/families/:familyId/photos/:id   { title?, description?, taken_at?, file_path?, album_id? }
  router.patch(`${base}/photos/:id`, authentifie, membre('contributor'), (ctx) => {
    const existante = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, existante.uploaded_by);
    const p = service.modifier(existante, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'photo.updated', 'photo', p.id, `Photo « ${p.title || p.id} » modifiée`);
    return ok(p);
  });

  // DELETE /api/families/:familyId/photos/:id
  router.delete(`${base}/photos/:id`, authentifie, membre('contributor'), (ctx) => {
    const p = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, p.uploaded_by);
    service.supprimer(p);
    activite.consigner(ctx.family.id, ctx.user.id, 'photo.deleted', 'photo', p.id, `Photo « ${p.title || p.id} » supprimée`);
    return noContent();
  });
};
