/* Mots de passe (scrypt) et jetons signés (HMAC-SHA256) — modules natifs uniquement. */
const crypto = require('crypto');
const { SECRET, TOKEN_TTL_S } = require('../config');

function hashPassword(motDePasse) {
  const sel = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(motDePasse, sel, 64).toString('hex');
  return `${sel}:${hash}`;
}

function verifierPassword(motDePasse, stocke) {
  const [sel, hash] = String(stocke).split(':');
  if (!sel || !hash) return false;
  const calcule = crypto.scryptSync(motDePasse, sel, 64);
  const attendu = Buffer.from(hash, 'hex');
  return calcule.length === attendu.length && crypto.timingSafeEqual(calcule, attendu);
}

const signer = (payload) => crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');

function creerJeton(userId) {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_S })
  ).toString('base64url');
  return `${payload}.${signer(payload)}`;
}

// Renvoie l'id de l'utilisateur, ou null si le jeton est invalide / expiré.
function lireJeton(jeton) {
  const [payload, signature] = String(jeton || '').split('.');
  if (!payload || !signature) return null;
  const attendu = signer(payload);
  if (signature.length !== attendu.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(attendu))) return null;
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return exp > Date.now() / 1000 ? sub : null;
  } catch {
    return null;
  }
}

const jetonAleatoire = () => crypto.randomBytes(24).toString('hex');

module.exports = { hashPassword, verifierPassword, creerJeton, lireJeton, jetonAleatoire };
