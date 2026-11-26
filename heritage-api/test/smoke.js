/* Test de bout en bout : node test/smoke.js  (aucune dépendance, Node >= 18) */
process.env.LATENCE_MS = '0';
process.env.SEED = '0';
const http = require('http');
const assert = require('assert');
const { router } = require('../server');

const serveur = http.createServer((req, res) => router.handle(req, res));
let base;

async function appel(methode, chemin, corps, token) {
  const r = await fetch(base + chemin, {
    method: methode,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const texte = await r.text();
  return { status: r.status, data: texte ? JSON.parse(texte) : undefined };
}
let n = 0;
const verifier = (nom, reel, attendu) => {
  assert.strictEqual(reel, attendu, `${nom} : attendu ${attendu}, reçu ${reel}`);
  console.log(`  ✔ ${++n}. ${nom}`);
};

(async () => {
  await new Promise((r) => serveur.listen(0, r));
  base = `http://localhost:${serveur.address().port}`;

  console.log('Auth');
  let r = await appel('POST', '/api/auth/register', { first_name: 'Marie', last_name: 'Rakoto', email: 'marie@test.mg', password: 'motdepasse123' });
  verifier('inscription → 201', r.status, 201);
  verifier('password_hash jamais exposé', r.data.user.password_hash, undefined);
  const marie = r.data.token;
  r = await appel('POST', '/api/auth/register', { first_name: 'M', email: 'x', password: '1' });
  verifier('inscription invalide → 422', r.status, 422);
  r = await appel('POST', '/api/auth/register', { first_name: 'Marie', last_name: 'R', email: 'MARIE@test.mg', password: 'motdepasse123' });
  verifier('email déjà pris → 409', r.status, 409);
  r = await appel('POST', '/api/auth/login', { email: 'marie@test.mg', password: 'faux' });
  verifier('mauvais mot de passe → 401', r.status, 401);
  r = await appel('POST', '/api/auth/login', { email: 'marie@test.mg', password: 'motdepasse123' });
  verifier('connexion → 200', r.status, 200);
  r = await appel('GET', '/api/auth/me');
  verifier('sans jeton → 401', r.status, 401);
  const jean = (await appel('POST', '/api/auth/register', { first_name: 'Jean', last_name: 'Rakoto', email: 'jean@test.mg', password: 'motdepasse123' })).data.token;
  const lanto = (await appel('POST', '/api/auth/register', { first_name: 'Lanto', last_name: 'Andria', email: 'lanto@test.mg', password: 'motdepasse123' })).data.token;

  console.log('Espace familial, invitations, rôles');
  r = await appel('POST', '/api/families', { name: 'Famille Rakoto' }, marie);
  verifier('création espace → 201', r.status, 201);
  verifier('créateur = owner', r.data.role, 'owner');
  const F = `/api/families/${r.data.id}`;
  r = await appel('GET', F, null, jean);
  verifier('non-membre → 404', r.status, 404);
  r = await appel('POST', `${F}/invitations`, { email: 'jean@test.mg', role: 'reader' }, marie);
  verifier('invitation → 201', r.status, 201);
  const tokenJean = r.data.token;
  r = await appel('POST', `${F}/invitations`, { email: 'jean@test.mg' }, marie);
  verifier('invitation en double → 409', r.status, 409);
  r = await appel('GET', '/api/invitations/mine', null, jean);
  verifier('mes invitations (1)', r.data.length, 1);
  r = await appel('POST', `/api/invitations/${tokenJean}/accept`, null, lanto);
  verifier('invitation d\'un autre email → 403', r.status, 403);
  r = await appel('POST', `/api/invitations/${tokenJean}/accept`, null, jean);
  verifier('accepter → 200', r.status, 200);
  r = await appel('POST', `/api/invitations/${tokenJean}/accept`, null, jean);
  verifier('ré-accepter → 409', r.status, 409);
  r = await appel('POST', `${F}/invitations`, { email: 'lanto@test.mg', role: 'contributor' }, marie);
  await appel('POST', `/api/invitations/${r.data.token}/accept`, null, lanto);
  r = await appel('GET', `${F}/members`, null, marie);
  verifier('3 membres', r.data.length, 3);
  const mJean = r.data.find((m) => m.email === 'jean@test.mg').id;
  const mLanto = r.data.find((m) => m.email === 'lanto@test.mg').id;
  const mMarie = r.data.find((m) => m.email === 'marie@test.mg').id;

  console.log('Personnes (CRUD + permissions)');
  r = await appel('POST', `${F}/persons`, { first_name: 'X', last_name: 'Y' }, jean);
  verifier('lecteur ne peut pas créer → 403', r.status, 403);
  r = await appel('POST', `${F}/persons`, { first_name: 'Rakoto', last_name: 'Andriamihaja', gender: 'male', birth_date: '1932-03-14', death_date: '1930-01-01' }, marie);
  verifier('décès avant naissance → 422', r.status, 422);
  const mk = async (d, t = marie) => (await appel('POST', `${F}/persons`, d, t)).data;
  const gp = await mk({ first_name: 'Rakoto', last_name: 'Andriamihaja', gender: 'male', birth_date: '1932-03-14' });
  const gm = await mk({ first_name: 'Soa', last_name: 'Razafy', gender: 'female', birth_date: '1936-07-21' });
  const pere = await mk({ first_name: 'Hery', last_name: 'Rakoto', gender: 'male', birth_date: '1960-05-09' });
  const mere = await mk({ first_name: 'Voahangy', last_name: 'Rasoanaivo', birth_date: '1963-01-30' });
  const kid = await mk({ first_name: 'Marie', last_name: 'Rakoto', birth_date: '1988-09-12' });
  const fichePar = await mk({ first_name: 'Tojo', last_name: 'Lanto' }, lanto);
  verifier('contributeur peut créer', typeof fichePar.id, 'number');
  r = await appel('PATCH', `${F}/persons/${gp.id}`, { biography: 'Menuisier' }, lanto);
  verifier('contributeur ne modifie pas la fiche d\'un autre → 403', r.status, 403);
  r = await appel('PATCH', `${F}/persons/${fichePar.id}`, { biography: 'ok' }, lanto);
  verifier('contributeur modifie sa fiche → 200', r.status, 200);
  r = await appel('GET', `${F}/persons?q=RAKOTO`, null, jean);
  verifier('recherche (insensible casse) → 3 résultats', r.data.length, 3);

  console.log('Relations');
  const rel = (a, b, t, tok = marie) => appel('POST', `${F}/relationships`, { person_id: a.id, related_person_id: b.id, relationship_type: t }, tok);
  verifier('conjoints → 201', (await rel(gp, gm, 'spouse')).status, 201);
  verifier('conjoints inversés → 409', (await rel(gm, gp, 'spouse')).status, 409);
  verifier('parent → 201', (await rel(gp, pere, 'parent')).status, 201);
  verifier('2e parent → 201', (await rel(gm, pere, 'parent')).status, 201);
  verifier('boucle généalogique → 409', (await rel(pere, gp, 'parent')).status, 409);
  verifier('relation inverse → 409', (await rel(pere, gp, 'parent')).status, 409);
  verifier('auto-relation → 422', (await rel(gp, gp, 'spouse')).status, 422);
  verifier('parent plus jeune que l\'enfant → 422', (await rel(kid, mere, 'parent')).status, 422);
  verifier('couple → 201', (await rel(pere, mere, 'spouse')).status, 201);
  verifier('parent kid (père) → 201', (await rel(pere, kid, 'parent')).status, 201);
  verifier('parent kid (mère) → 201', (await rel(mere, kid, 'parent')).status, 201);
  verifier('3e parent → 409', (await rel(gp, kid, 'parent')).status, 409);
  r = await appel('GET', `${F}/persons/${kid.id}/relatives`, null, jean);
  verifier('proches : 2 parents', r.data.parents.length, 2);

  console.log('Arbre');
  r = await appel('GET', `${F}/tree`, null, jean);
  verifier('1 lignée principale + 1 personne isolée', r.data.roots.length, 2);
  const racine = r.data.roots.find((x) => x.person.id === gp.id);
  verifier('racine : conjoint rattaché', racine.spouses[0].id, gm.id);
  verifier('génération 2', racine.children[0].person.id, pere.id);
  verifier('génération 3', racine.children[0].children[0].person.id, kid.id);
  r = await appel('GET', `${F}/tree?root=${kid.id}`, null, jean);
  verifier('ancêtres de Marie : 2 parents', r.data.ancestors.length, 2);
  r = await appel('GET', `${F}/tree?root=${gp.id}&depth=1`, null, jean);
  verifier('profondeur limitée (petits-enfants masqués)', r.data.root.children[0].hidden_children, 1);

  console.log('Albums et photos');
  r = await appel('POST', `${F}/albums`, { name: 'Famadihana 2015' }, lanto);
  verifier('album → 201', r.status, 201);
  const album = r.data.id;
  r = await appel('POST', `${F}/albums/${album}/photos`, { file_path: 'https://exemple.mg/1.jpg', title: 'Cortège', taken_at: '2015-08-15' }, lanto);
  verifier('photo → 201', r.status, 201);
  const photo1 = r.data.id;
  await appel('POST', `${F}/albums/${album}/photos`, { file_path: 'https://exemple.mg/2.jpg' }, lanto);
  r = await appel('GET', `${F}/albums/${album}`, null, jean);
  verifier('2 photos', r.data.photo_count, 2);
  verifier('1re photo = couverture auto', r.data.cover.id, photo1);
  r = await appel('POST', `${F}/albums/${album}/photos`, { title: 'sans fichier' }, lanto);
  verifier('photo sans file_path → 422', r.status, 422);
  await appel('DELETE', `${F}/photos/${photo1}`, null, lanto);
  r = await appel('GET', `${F}/albums/${album}`, null, jean);
  verifier('couverture reportée après suppression', r.data.cover.file_path, 'https://exemple.mg/2.jpg');

  console.log('Histoires');
  r = await appel('POST', `${F}/stories`, { title: 'Le départ pour Antsirabe', content: 'En 1955, Rakoto quitte son village…', story_date: '1955-06-01' }, marie);
  verifier('histoire → 201', r.status, 201);
  const story = r.data.id;
  r = await appel('GET', `${F}/stories?q=antsirabe`, null, jean);
  verifier('recherche histoire', r.data.length, 1);
  verifier('liste sans contenu complet', r.data[0].content, undefined);
  r = await appel('GET', `${F}/stories/${story}`, null, jean);
  verifier('détail avec contenu', typeof r.data.content, 'string');

  console.log('Rôles et membres');
  r = await appel('PATCH', `${F}/members/${mJean}`, { role: 'editor' }, jean);
  verifier('un lecteur ne gère pas les rôles → 403', r.status, 403);
  r = await appel('PATCH', `${F}/members/${mJean}`, { role: 'editor' }, marie);
  verifier('promotion en éditeur → 200', r.status, 200);
  r = await appel('PATCH', `${F}/persons/${gp.id}`, { biography: 'Menuisier à Antsirabe' }, jean);
  verifier('éditeur modifie tout → 200', r.status, 200);
  r = await appel('PATCH', `${F}/members/${mMarie}`, { role: 'reader' }, marie);
  verifier('le propriétaire est intouchable → 403', r.status, 403);
  r = await appel('PATCH', `${F}/members/${mLanto}`, { role: 'owner' }, marie);
  verifier('« owner » non attribuable → 422', r.status, 422);
  r = await appel('DELETE', `${F}/members/${mMarie}`, null, marie);
  verifier('le propriétaire ne peut pas partir → 409', r.status, 409);
  r = await appel('DELETE', `${F}/members/${mLanto}`, null, lanto);
  verifier('quitter l\'espace → 204', r.status, 204);

  console.log('Journal d\'activité');
  r = await appel('GET', `${F}/activity?limit=100`, null, jean);
  assert(r.data.length > 15, 'journal trop court');
  verifier('journal : plus récent en premier', r.data[0].id > r.data[1].id, true);
  verifier('journal : auteur renseigné', typeof r.data[0].user.first_name, 'string');
  r = await appel('GET', `${F}/activity?entity_type=person`, null, jean);
  verifier('journal filtré par type', r.data.every((l) => l.entity_type === 'person'), true);

  console.log('Suppressions');
  r = await appel('DELETE', `${F}/persons/${pere.id}`, null, marie);
  verifier('suppression personne → 204', r.status, 204);
  r = await appel('GET', `${F}/relationships?person_id=${pere.id}`, null, marie);
  verifier('ses relations sont supprimées', r.data.length, 0);
  r = await appel('DELETE', F, null, jean);
  verifier('seul le propriétaire supprime l\'espace → 403', r.status, 403);
  r = await appel('DELETE', F, null, marie);
  verifier('suppression espace → 204', r.status, 204);
  r = await appel('GET', `${F}/persons`, null, marie);
  verifier('espace supprimé → 404', r.status, 404);

  console.log(`\nTous les tests passent (${n}).`);
  serveur.close();
})().catch((e) => {
  console.error('\n✘ ÉCHEC :', e.message);
  process.exit(1);
});
