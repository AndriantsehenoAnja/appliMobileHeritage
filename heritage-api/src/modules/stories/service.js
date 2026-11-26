const { db } = require('../../core/db');
const { Validateur } = require('../../core/validation');
const { introuvable } = require('../../core/errors');
const { normaliser } = require('../../core/utils');

const valider = (corps, partiel) =>
  new Validateur(corps, partiel)
    .texte('title', { requis: true, max: 200 })
    .texte('content', { requis: true, max: 200000 })
    .date('story_date')
    .texte('cover_image', { max: 500 })
    .verifier();

function trouver(familyId, id) {
  const s = db.stories.first((x) => x.family_id === familyId && x.id === Number(id));
  if (!s) throw introuvable('Histoire introuvable.');
  return s;
}

// Liste allégée : un extrait à la place du contenu complet. ?q=recherche
function lister(familyId, { q } = {}) {
  const terme = normaliser(q);
  return db.stories
    .where((s) => s.family_id === familyId && (!terme || normaliser(`${s.title} ${s.content}`).includes(terme)))
    .sort((a, b) => (b.story_date || b.created_at.slice(0, 10)).localeCompare(a.story_date || a.created_at.slice(0, 10)) || b.id - a.id)
    .map(({ content, ...reste }) => ({
      ...reste,
      excerpt: content.length > 200 ? `${content.slice(0, 200).trimEnd()}…` : content,
    }));
}

const creer = (familyId, user, corps) => {
  const d = valider(corps, false);
  return db.stories.insert({ family_id: familyId, story_date: null, cover_image: null, ...d, created_by: user.id });
};

const modifier = (story, corps) => db.stories.update(story.id, valider(corps, true));

const supprimer = (story) => db.stories.remove(story.id);

module.exports = { trouver, lister, creer, modifier, supprimer };
