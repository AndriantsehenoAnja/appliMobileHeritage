const { authentifie, membre } = require('../../core/middleware');
const { ok } = require('../../core/http');
const service = require('./service');

module.exports = (router) => {
  // GET /api/families/:familyId/activity   ?limit=50&entity_type=person&user_id=1&before=120
  router.get('/api/families/:familyId/activity', authentifie, membre('reader'), (ctx) =>
    ok(service.lister(ctx.family.id, ctx.query))
  );
};
