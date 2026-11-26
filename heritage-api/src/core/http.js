const { LATENCE_MS } = require('../config');

const TAILLE_MAX = 2 * 1024 * 1024; // 2 Mo de JSON

function envoyer(res, statut, donnees) {
  const corps = donnees === undefined ? '' : JSON.stringify(donnees);
  setTimeout(() => {
    res.writeHead(statut, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end(corps);
  }, LATENCE_MS);
}

// Renvoie un objet, {} si le corps est vide, ou null si le JSON est invalide.
function lireCorps(req) {
  return new Promise((resolve) => {
    let brut = '';
    let trop = false;
    req.on('data', (morceau) => {
      if (brut.length > TAILLE_MAX) trop = true;
      else brut += morceau;
    });
    req.on('end', () => {
      if (trop) return resolve(null);
      if (!brut) return resolve({});
      try {
        const json = JSON.parse(brut);
        resolve(json && typeof json === 'object' && !Array.isArray(json) ? json : null);
      } catch {
        resolve(null);
      }
    });
  });
}

// Réponses typées renvoyées par les gestionnaires de routes
const ok = (data) => ({ status: 200, data });
const created = (data) => ({ status: 201, data });
const noContent = () => ({ status: 204, data: undefined });

module.exports = { envoyer, lireCorps, ok, created, noContent };
