const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { HttpError, conflit } = require('../../core/errors');
const { hashPassword, verifierPassword, creerJeton } = require('../../core/security');

// Ne jamais exposer password_hash
const publique = ({ password_hash, ...user }) => user;

function inscrire(corps) {
  const d = new Validateur(corps)
    .texte('first_name', { requis: true, max: 100 })
    .texte('last_name', { requis: true, max: 100 })
    .email('email')
    .texte('password', { requis: true, min: 8, max: 200, trim: false })
    .verifier();

  if (db.users.first((u) => u.email === d.email)) throw conflit('Un compte existe déjà avec cet email.');

  const user = db.users.insert({
    first_name: d.first_name,
    last_name: d.last_name,
    email: d.email,
    password_hash: hashPassword(d.password),
    profile_photo: null,
  });
  return { user: publique(user), token: creerJeton(user.id) };
}

function connecter(corps) {
  const d = new Validateur(corps)
    .email('email')
    .texte('password', { requis: true, max: 200, trim: false })
    .verifier();

  const user = db.users.first((u) => u.email === d.email);
  if (!user || !verifierPassword(d.password, user.password_hash)) {
    throw new HttpError(401, 'Email ou mot de passe incorrect.');
  }
  return { user: publique(user), token: creerJeton(user.id) };
}

function modifierProfil(user, corps) {
  const d = new Validateur(corps, true)
    .texte('first_name', { requis: true, max: 100 })
    .texte('last_name', { requis: true, max: 100 })
    .texte('profile_photo', { max: 500 })
    .verifier();
  return publique(db.users.update(user.id, d));
}

module.exports = { inscrire, connecter, modifierProfil, publique };
