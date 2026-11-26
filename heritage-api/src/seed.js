/* Données de démonstration (désactivables avec SEED=0). */
const auth = require('./modules/auth/service');
const familles = require('./modules/families/service');
const membres = require('./modules/members/service');
const invitations = require('./modules/invitations/service');
const personnes = require('./modules/persons/service');
const relations = require('./modules/relationships/service');
const albums = require('./modules/albums/service');
const photos = require('./modules/photos/service');
const histoires = require('./modules/stories/service');
const activite = require('./modules/activity/service');
const { db } = require('./core/db');

function seed() {
  const marie = auth.inscrire({ first_name: 'Marie', last_name: 'Rakoto', email: 'marie@heritage.mg', password: 'motdepasse123' }).user;
  const jean = auth.inscrire({ first_name: 'Jean', last_name: 'Rakoto', email: 'jean@heritage.mg', password: 'motdepasse123' }).user;
  auth.inscrire({ first_name: 'Lanto', last_name: 'Andria', email: 'lanto@heritage.mg', password: 'motdepasse123' });

  const f = familles.creer(marie, { name: 'Famille Rakoto', description: "L'histoire de nos ancêtres, d'Antsirabe à Antananarivo." });
  activite.consigner(f.id, marie.id, 'family.created', 'family', f.id, `Espace « ${f.name} » créé`);
  membres.ajouter(f.id, jean.id, 'editor');
  const ownerMember = db.family_members.first((m) => m.family_id === f.id && m.user_id === marie.id);
  invitations.inviter(f, ownerMember, { email: 'lanto@heritage.mg', role: 'contributor' });

  const p = (d) => personnes.creer(f.id, marie, d);
  const grandPere = p({ first_name: 'Rakoto', last_name: 'Andriamihaja', gender: 'male', birth_date: '1932-03-14', death_date: '2009-11-02', birth_place: 'Antsirabe' });
  const grandMere = p({ first_name: 'Soa', last_name: 'Razafy', gender: 'female', birth_date: '1936-07-21', birth_place: 'Ambositra' });
  const pere = p({ first_name: 'Hery', last_name: 'Rakoto', gender: 'male', birth_date: '1960-05-09', birth_place: 'Antsirabe' });
  const mere = p({ first_name: 'Voahangy', last_name: 'Rasoanaivo', gender: 'female', birth_date: '1963-01-30', birth_place: 'Fianarantsoa' });
  const enfant1 = p({ first_name: 'Marie', last_name: 'Rakoto', gender: 'female', birth_date: '1988-09-12', birth_place: 'Antananarivo' });
  const enfant2 = p({ first_name: 'Jean', last_name: 'Rakoto', gender: 'male', birth_date: '1991-02-03', birth_place: 'Antananarivo' });

  const rel = (a, b, t) => relations.creer(f.id, { person_id: a.id, related_person_id: b.id, relationship_type: t });
  rel(grandPere, grandMere, 'spouse');
  rel(grandPere, pere, 'parent');
  rel(grandMere, pere, 'parent');
  rel(pere, mere, 'spouse');
  rel(pere, enfant1, 'parent');
  rel(mere, enfant1, 'parent');
  rel(pere, enfant2, 'parent');
  rel(mere, enfant2, 'parent');

  const album = albums.creer(f.id, marie, { name: 'Famadihana 2015', description: 'Retournement des morts à Antsirabe.' });
  photos.ajouter(db.albums.get(album.id), marie, { file_path: 'https://exemple.mg/photos/famadihana-1.jpg', title: 'Le cortège', taken_at: '2015-08-15' });
  photos.ajouter(db.albums.get(album.id), marie, { file_path: 'https://exemple.mg/photos/famadihana-2.jpg', title: 'Toute la famille réunie', taken_at: '2015-08-15' });

  histoires.creer(f.id, marie, {
    title: 'Le départ de Rakoto pour Antsirabe',
    story_date: '1955-06-01',
    content: "En 1955, Rakoto quitte son village avec pour seul bagage une charrette et le savoir-faire de son père. Il s'installe à Antsirabe où il ouvre un petit atelier de menuiserie…",
  });
  return { email: 'marie@heritage.mg', motDePasse: 'motdepasse123' };
}

module.exports = { seed };
