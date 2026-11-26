const { authentifie } = require('../../core/middleware');
const { ok, created } = require('../../core/http');
const service = require('./service');

module.exports = (router) => {
  // POST /api/auth/register   { first_name, last_name, email, password }
  router.post('/api/auth/register', (ctx) => created(service.inscrire(ctx.body)));

  // POST /api/auth/login      { email, password }
  router.post('/api/auth/login', (ctx) => ok(service.connecter(ctx.body)));

  // GET /api/auth/me
  router.get('/api/auth/me', authentifie, (ctx) => ok(service.publique(ctx.user)));

  // PATCH /api/auth/me        { first_name?, last_name?, profile_photo? }
  router.patch('/api/auth/me', authentifie, (ctx) => ok(service.modifierProfil(ctx.user, ctx.body)));
};
