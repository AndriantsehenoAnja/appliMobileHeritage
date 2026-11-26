const { URL } = require('url');
const { envoyer, lireCorps } = require('./http');
const { HttpError } = require('./errors');

/*
 * Routeur minimal. Une route = méthode + motif ("/api/x/:id") + une chaîne de gestionnaires.
 * Un gestionnaire reçoit `ctx` ({ req, params, query, body, user, family, member }).
 * Les gardes ne renvoient rien ; le dernier gestionnaire renvoie ok() / created() / noContent().
 */
class Router {
  constructor() {
    this.routes = [];
  }

  add(methode, motif, ...gestionnaires) {
    const cles = [];
    const re = new RegExp('^' + motif.replace(/:([a-zA-Z]+)/g, (_, k) => (cles.push(k), '([^/]+)')) + '$');
    this.routes.push({ methode, motif, re, cles, gestionnaires });
  }
  get(...a) { this.add('GET', ...a); }
  post(...a) { this.add('POST', ...a); }
  patch(...a) { this.add('PATCH', ...a); }
  put(...a) { this.add('PUT', ...a); }
  delete(...a) { this.add('DELETE', ...a); }

  async handle(req, res) {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const chemin = url.pathname.replace(/\/+$/, '') || '/';
      const m = req.method;
      if (m === 'OPTIONS') return envoyer(res, 204);

      for (const route of this.routes) {
        if (route.methode !== m) continue;
        const r = route.re.exec(chemin);
        if (!r) continue;

        const params = {};
        route.cles.forEach((k, i) => (params[k] = decodeURIComponent(r[i + 1])));
        const ctx = { req, url, params, query: Object.fromEntries(url.searchParams), body: {} };

        if (['POST', 'PUT', 'PATCH'].includes(m)) {
          const corps = await lireCorps(req);
          if (corps === null) return envoyer(res, 400, { message: 'JSON invalide.' });
          ctx.body = corps;
        }
        for (const gestionnaire of route.gestionnaires) {
          const reponse = await gestionnaire(ctx);
          if (reponse !== undefined) return envoyer(res, reponse.status, reponse.data);
        }
        return envoyer(res, 500, { message: 'Aucune réponse produite.' });
      }
      return envoyer(res, 404, { message: `Route inconnue : ${m} ${chemin}` });
    } catch (e) {
      if (e instanceof HttpError) {
        return envoyer(res, e.status, { message: e.message, ...(e.erreurs && { erreurs: e.erreurs }) });
      }
      if (e instanceof URIError) return envoyer(res, 400, { message: 'URL invalide.' });
      console.error(e);
      return envoyer(res, 500, { message: 'Erreur interne.' });
    }
  }
}

module.exports = { Router };
