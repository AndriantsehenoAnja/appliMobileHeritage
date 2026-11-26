const { authentifie, membre } = require('../../core/middleware');
const { ok } = require('../../core/http');
const service = require('./service');

module.exports = (router) => {
  // GET /api/families/:familyId/tree   ?root=<person_id>&depth=5
  router.get('/api/families/:familyId/tree', authentifie, membre('reader'), (ctx) =>
    ok(service.construire(ctx.family.id, ctx.query))
  );
};
