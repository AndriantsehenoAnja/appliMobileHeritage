# Heritage API

Mini-API pour l'application d'arbre généalogique familial. Même esprit que l'API « Gargote » :
**aucune dépendance**, données **en mémoire** (un redémarrage remet tout à zéro), JSON, messages d'erreur en français.

```bash
node server.js          # http://localhost:3000/api   (Node 18+)
npm test                # test de bout en bout (67 vérifications)
```

Variables facultatives : `PORT`, `LATENCE_MS` (défaut 300, `0` pour désactiver), `SEED=0` (sans données de démo), `JWT_SECRET`.
Données de démo : compte **marie@heritage.mg / motdepasse123** (propriétaire de « Famille Rakoto »).

## Structure : une fonctionnalité = un module

```
server.js                    assemble les modules
src/
  config.js
  seed.js                    données de démonstration
  core/                      socle commun
    db.js                    tables en mémoire (mêmes noms que le schéma SQL)
    router.js  http.js       routeur, réponses JSON, CORS
    middleware.js            authentifie / membre('rôle')
    permissions.js           rôles et droits
    security.js              scrypt + jetons HMAC
    validation.js            validateur (erreurs 422)
  modules/
    auth/          inscription, connexion, profil
    families/      espaces familiaux
    members/       membres et rôles
    invitations/   invitations par email
    persons/       CRUD des personnes
    relationships/ parents/enfants, conjoints
    tree/          affichage de l'arbre
    albums/        albums
    photos/        photos
    stories/       histoires familiales
    activity/      journal d'activité
      routes.js    couche HTTP (URL, droits)
      service.js   logique métier
```

## Authentification

`POST /api/auth/register` ou `/login` renvoie `{ user, token }`. Ensuite, sur chaque appel :
`Authorization: Bearer <token>`.

## Rôles

| Rôle | Peut faire |
|---|---|
| `reader` | tout lire |
| `contributor` | + créer personnes, relations, albums, photos, histoires ; modifier/supprimer **ses propres** contenus |
| `editor` | + modifier/supprimer tous les contenus, supprimer des relations |
| `admin` | + gérer membres, invitations, infos de l'espace |
| `owner` | + supprimer l'espace, nommer/retirer des admins (un seul : le créateur) |

## Routes

| Méthode | Route | Rôle min. | Description |
|---|---|---|---|
| **Auth** | | | |
| POST | `/api/auth/register` | — | `{ first_name, last_name, email, password(≥8) }` |
| POST | `/api/auth/login` | — | `{ email, password }` |
| GET / PATCH | `/api/auth/me` | connecté | profil (`first_name`, `last_name`, `profile_photo`) |
| **Espaces** | | | |
| POST | `/api/families` | connecté | `{ name, description?, cover_image? }` → vous êtes `owner` |
| GET | `/api/families` | connecté | mes espaces (avec mon rôle) |
| GET | `/api/families/:familyId` | reader | détail + compteurs |
| PATCH | `/api/families/:familyId` | admin | modifier |
| DELETE | `/api/families/:familyId` | owner | supprime tout le contenu |
| **Membres** | | | |
| GET | `/api/families/:familyId/members` | reader | liste |
| PATCH | `…/members/:memberId` | admin | `{ role }` |
| DELETE | `…/members/:memberId` | admin (ou soi-même) | retirer / quitter |
| **Invitations** | | | |
| POST | `/api/families/:familyId/invitations` | admin | `{ email, role? }` → renvoie un `token` |
| GET | `/api/families/:familyId/invitations` | admin | `?status=pending` |
| DELETE | `…/invitations/:id` | admin | annule |
| GET | `/api/invitations/mine` | connecté | mes invitations en attente |
| POST | `/api/invitations/:token/accept` | connecté | rejoindre l'espace |
| **Personnes** | | | |
| GET | `/api/families/:familyId/persons` | reader | `?q=&gender=&alive=` |
| GET | `…/persons/:id` | reader | |
| POST | `…/persons` | contributor | `{ first_name, last_name, gender?, birth_date?, birth_place?, death_date?, death_place?, biography?, profile_photo? }` |
| PATCH / DELETE | `…/persons/:id` | contributor* | |
| **Relations** | | | |
| GET | `…/relationships` | reader | `?person_id=&type=` |
| POST | `…/relationships` | contributor | `{ person_id, related_person_id, relationship_type: "parent"\|"spouse" }` (parent : `person_id` est le parent) |
| DELETE | `…/relationships/:id` | editor | |
| GET | `…/persons/:id/relatives` | reader | `{ parents, children, spouses, siblings }` |
| **Arbre** | | | |
| GET | `…/tree` | reader | `?root=<person_id>&depth=` → `{ roots: [{ person, spouses, children }] }` ou, avec `root`, `{ root, ancestors }` |
| **Albums / photos** | | | |
| GET / POST | `…/albums` | reader / contributor | `{ name, description? }` |
| GET / PATCH / DELETE | `…/albums/:id` | reader / contributor* | PATCH : `cover_photo_id` possible |
| GET / POST | `…/albums/:albumId/photos` | reader / contributor | `{ file_path, title?, description?, taken_at? }` |
| GET / PATCH / DELETE | `…/photos/:id` | reader / contributor* | PATCH : `album_id` pour déplacer |
| **Histoires** | | | |
| GET / POST | `…/stories` | reader / contributor | `?q=` · `{ title, content, story_date?, cover_image? }` |
| GET / PATCH / DELETE | `…/stories/:id` | reader / contributor* | |
| **Journal** | | | |
| GET | `…/activity` | reader | `?limit=&entity_type=&user_id=&before=` |

`…` = `/api/families/:familyId`. \* contributor : seulement ses propres contenus ; editor et + : tous.

## Codes d'erreur

`400` JSON invalide · `401` non connecté · `403` droits insuffisants · `404` introuvable (ou espace non accessible) ·
`409` conflit (doublon, boucle généalogique, 3e parent…) · `410` invitation expirée ·
`422` `{ message, erreurs: { champ: "…" } }` validation.

## Exemple

```bash
curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"marie@heritage.mg","password":"motdepasse123"}'

curl -s localhost:3000/api/families/1/tree -H "Authorization: Bearer $TOKEN"
```

## Écarts volontaires avec le schéma SQL

- Photos : on stocke `file_path` (URL/chemin) ; pas d'envoi de fichier binaire.
- Le jeton d'invitation est renvoyé dans la réponse (en production il partirait par email).
- Pas de transfert de propriété ni de mot de passe oublié (hors périmètre).
