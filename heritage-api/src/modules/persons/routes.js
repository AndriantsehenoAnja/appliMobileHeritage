const { authentifie, membre, exigerModification } = require('../../core/middleware');
const { ok, created, noContent } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');

const nom = (p) => `${p.first_name} ${p.last_name}`;

module.exports = (router) => {
  const base = '/api/families/:familyId/persons';

  // GET /api/families/:familyId/persons   ?q=rakoto&gender=female&alive=true
  router.get(base, authentifie, membre('reader'), (ctx) => ok(service.lister(ctx.family.id, ctx.query)));

  // GET /api/families/:familyId/persons/:id
  router.get(`${base}/:id`, authentifie, membre('reader'), (ctx) =>
    ok(service.trouver(ctx.family.id, ctx.params.id))
  );

  // POST /api/families/:familyId/persons   (contributeur et +)
  //   { first_name, last_name, gender?, birth_date?, birth_place?, death_date?, death_place?, biography?, profile_photo? }
  router.post(base, authentifie, membre('contributor'), (ctx) => {
    const p = service.creer(ctx.family.id, ctx.user, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'person.created', 'person', p.id, `${nom(p)} ajouté(e) à l'arbre`);
    return created(p);
  });

  // PATCH /api/families/:familyId/persons/:id   (éditeur, ou contributeur sur ses propres fiches)
  router.patch(`${base}/:id`, authentifie, membre('contributor'), (ctx) => {
    const existante = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, existante.created_by);
    const p = service.modifier(existante, ctx.body);
    activite.consigner(ctx.family.id, ctx.user.id, 'person.updated', 'person', p.id, `Fiche de ${nom(p)} modifiée`);
    return ok(p);
  });

  // DELETE /api/families/:familyId/persons/:id   (supprime aussi ses relations)
  router.delete(`${base}/:id`, authentifie, membre('contributor'), (ctx) => {
    const p = service.trouver(ctx.family.id, ctx.params.id);
    exigerModification(ctx, p.created_by);
    service.supprimer(p);
    activite.consigner(ctx.family.id, ctx.user.id, 'person.deleted', 'person', p.id, `${nom(p)} supprimé(e) de l'arbre`);
    return noContent();
  });
};
