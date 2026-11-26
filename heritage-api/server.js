/*
 * API « Heritage » — arbre généalogique familial.
 * Aucune dépendance : lancer avec   node server.js
 * Écoute sur http://localhost:3000/api
 *
 * Les données vivent en mémoire : un redémarrage remet tout à zéro.
 * Authentification : en-tête  Authorization: Bearer <token>  (obtenu via /api/auth/register ou /login).
 */
const http = require('http');
const { PORT, SEED } = require('./src/config');
const { Router } = require('./src/core/router');
const { ok } = require('./src/core/http');

const router = new Router();

router.get('/api', () => ok({ nom: 'Heritage API', version: '1.0.0' }));

// Une fonctionnalité = un module (routes.js = couche HTTP, service.js = logique métier).
[
  'auth',          // inscription, connexion, profil
  'families',      // espaces familiaux
  'members',       // membres et rôles
  'invitations',   // invitations par email
  'persons',       // CRUD des personnes
  'relationships', // parents/enfants, conjoints
  'tree',          // affichage de l'arbre
  'albums',        // albums
  'photos',        // photos
  'stories',       // histoires familiales
  'activity',      // journal d'activité
].forEach((nom) => require(`./src/modules/${nom}/routes`)(router));

if (require.main === module) {
  http.createServer((req, res) => router.handle(req, res)).listen(PORT, '0.0.0.0', () => {
    console.log(`API Heritage prête sur http://localhost:${PORT}/api`);
    if (SEED) {
      const { email, motDePasse } = require('./src/seed').seed();
      console.log(`Données de démonstration chargées — compte : ${email} / ${motDePasse}`);
    }
    console.log(`${router.routes.length} routes enregistrées (voir README.md).`);
  });
}

module.exports = { router };
