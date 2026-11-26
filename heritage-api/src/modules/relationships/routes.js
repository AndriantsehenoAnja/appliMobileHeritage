const { authentifie, membre } = require('../../core/middleware');
const { ok, created, noContent } = require('../../core/http');
const activite = require('../activity/service');
const service = require('./service');

const nom = (p) => `${p.first_name} ${p.last_name}`;

module.exports = (router) => {
  const base = '/api/families/:familyId';

  // GET /api/families/:familyId/relationships   ?person_id=3&type=parent
  router.get(`${base}/relationships`, authentifie, membre('reader'), (ctx) =>
    ok(service.lister(ctx.family.id, ctx.query))
  );

  // POST /api/families/:familyId/relationships   (contributeur et +)
  //   { person_id, related_person_id, relationship_type: "parent" | "spouse" }
  //   parent : person_id est le PARENT de related_person_id
  router.post(`${base}/relationships`, authentifie, membre('contributor'), (ctx) => {
    const r = service.creer(ctx.family.id, ctx.body);
    const libelle = r.relationship_type === 'parent'
      ? `${nom(r.person)} est parent de ${nom(r.related_person)}`
      : `${nom(r.person)} et ${nom(r.related_person)} sont conjoints`;
    activite.consigner(ctx.family.id, ctx.user.id, 'relationship.created', 'relationship', r.id, libelle);
    return created(r);
  });

  // DELETE /api/families/:familyId/relationships/:id   (éditeur et +)
  router.delete(`${base}/relationships/:id`, authentifie, membre('editor'), (ctx) => {
    const r = service.trouver(ctx.family.id, ctx.params.id);
    service.supprimer(r);
    activite.consigner(ctx.family.id, ctx.user.id, 'relationship.deleted', 'relationship', r.id, 'Relation supprimée');
    return noContent();
  });

  // GET /api/families/:familyId/persons/:id/relatives   → { parents, children, spouses, siblings }
  router.get(`${base}/persons/:id/relatives`, authentifie, membre('reader'), (ctx) =>
    ok(service.proches(ctx.family.id, ctx.params.id))
  );
};
