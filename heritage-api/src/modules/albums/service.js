const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { invalide, introuvable } = require('../../core/errors');

function enrichir(album) {
  const photos = db.photos.where((p) => p.album_id === album.id);
  const couv = album.cover_photo_id ? db.photos.get(album.cover_photo_id) : null;
  return {
    ...album,
    photo_count: photos.length,
    cover: couv ? { id: couv.id, file_path: couv.file_path } : null,
  };
}

function trouver(familyId, id) {
  const a = db.albums.first((x) => x.family_id === familyId && x.id === Number(id));
  if (!a) throw introuvable('Album introuvable.');
  return a;
}

const lister = (familyId) =>
  db.albums.where((a) => a.family_id === familyId).sort((a, b) => b.id - a.id).map(enrichir);

function creer(familyId, user, corps) {
  const d = new Validateur(corps)
    .texte('name', { requis: true, max: 150 })
    .texte('description', { max: 5000 })
    .verifier();
  return enrichir(
    db.albums.insert({ family_id: familyId, name: d.name, description: d.description ?? null, cover_photo_id: null, created_by: user.id })
  );
}

function modifier(album, corps) {
  const d = new Validateur(corps, true)
    .texte('name', { requis: true, max: 150 })
    .texte('description', { max: 5000 })
    .entier('cover_photo_id')
    .verifier();

  if (corps.cover_photo_id === null) d.cover_photo_id = null;
  if (d.cover_photo_id) {
    const photo = db.photos.get(d.cover_photo_id);
    if (!photo || photo.album_id !== album.id) {
      throw invalide('Données invalides.', { cover_photo_id: 'La photo de couverture doit appartenir à cet album.' });
    }
  }
  return enrichir(db.albums.update(album.id, d));
}

// Supprime l'album et ses photos (ON DELETE CASCADE).
function supprimer(album) {
  db.albums.update(album.id, { cover_photo_id: null });
  db.photos.removeWhere((p) => p.album_id === album.id);
  db.albums.remove(album.id);
}

module.exports = { lister, trouver, creer, modifier, supprimer, enrichir };
