/*
 * Une photo est référencée par son `file_path` (URL ou chemin d'un fichier déjà hébergé) :
 * l'envoi binaire est volontairement hors périmètre de ce mini-serveur.
 */
const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { introuvable } = require('../../core/errors');
const albums = require('../albums/service');

function trouver(familyId, id) {
  const p = db.photos.first((x) => x.family_id === familyId && x.id === Number(id));
  if (!p) throw introuvable('Photo introuvable.');
  return p;
}

const lister = (album) =>
  db.photos.where((p) => p.album_id === album.id).sort((a, b) => (b.taken_at || '').localeCompare(a.taken_at || '') || b.id - a.id);

function ajouter(album, user, corps) {
  const d = new Validateur(corps)
    .texte('file_path', { requis: true, max: 500 })
    .texte('title', { max: 150 })
    .texte('description', { max: 5000 })
    .date('taken_at')
    .verifier();

  const photo = db.photos.insert({
    album_id: album.id,
    family_id: album.family_id,
    title: d.title ?? null,
    description: d.description ?? null,
    file_path: d.file_path,
    taken_at: d.taken_at ?? null,
    uploaded_by: user.id,
  });
  if (!album.cover_photo_id) db.albums.update(album.id, { cover_photo_id: photo.id }); // 1re photo = couverture
  return photo;
}

// Peut aussi déplacer la photo vers un autre album du même espace (album_id).
function modifier(photo, corps) {
  const d = new Validateur(corps, true)
    .texte('file_path', { requis: true, max: 500 })
    .texte('title', { max: 150 })
    .texte('description', { max: 5000 })
    .date('taken_at')
    .entier('album_id')
    .verifier();

  if (d.album_id && d.album_id !== photo.album_id) {
    const cible = albums.trouver(photo.family_id, d.album_id); // 404 si autre espace
    retirerCouverture(photo);
    if (!cible.cover_photo_id) db.albums.update(cible.id, { cover_photo_id: photo.id });
  } else {
    delete d.album_id;
  }
  return db.photos.update(photo.id, d);
}

// Si la photo était la couverture de son album, on prend la plus récente restante (ou rien).
function retirerCouverture(photo) {
  const album = db.albums.get(photo.album_id);
  if (album && album.cover_photo_id === photo.id) {
    const autre = db.photos.where((p) => p.album_id === album.id && p.id !== photo.id).pop();
    db.albums.update(album.id, { cover_photo_id: autre ? autre.id : null });
  }
}

function supprimer(photo) {
  retirerCouverture(photo);
  db.photos.remove(photo.id);
}

module.exports = { trouver, lister, ajouter, modifier, supprimer };
