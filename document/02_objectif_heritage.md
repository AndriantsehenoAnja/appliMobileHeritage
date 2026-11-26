# Heritage — Objectif et vision du projet

## 1. Contexte

Les histoires familiales sont souvent conservées dans des albums papier, des documents administratifs, des lettres ou dans la mémoire des personnes âgées. Ces informations peuvent être dispersées, difficiles à retrouver et parfois perdues avec le temps.

Les familles peuvent également rencontrer des difficultés pour partager les informations entre plusieurs générations ou pour savoir qui est lié à qui.

Heritage répond à ce besoin en proposant un espace numérique privé, collaboratif et organisé pour conserver la mémoire d'une famille.

## 2. Objectif général

L'objectif principal de Heritage est de permettre à une famille de construire, enrichir, consulter et transmettre son patrimoine généalogique et historique au fil des générations.

L'application doit permettre de relier les personnes entre elles, de documenter leur parcours et de conserver les souvenirs associés à l'histoire familiale.

## 3. Objectifs spécifiques

Heritage vise à :

1. **Construire un arbre généalogique** : représenter les générations et les liens familiaux dans une interface facile à consulter.
2. **Centraliser les informations** : regrouper les fiches des membres, les dates, les lieux et les biographies.
3. **Préserver les souvenirs** : conserver les photos, vidéos, documents, lettres et témoignages.
4. **Favoriser la collaboration** : permettre à plusieurs membres de contribuer à un même espace familial.
5. **Fiabiliser les informations** : proposer des mécanismes de validation, de correction et d'historique.
6. **Transmettre la mémoire familiale** : rendre les informations accessibles aux générations futures, dans le respect de la vie privée.
7. **Faire découvrir les liens familiaux** : aider les utilisateurs à comprendre leur relation avec les autres personnes de l'arbre.

## 4. Public cible

- Les familles qui souhaitent documenter leur histoire.
- Les personnes qui recherchent leurs origines et leurs ancêtres.
- Les familles dispersées géographiquement.
- Les personnes âgées souhaitant transmettre leurs souvenirs.
- Les associations ou groupes qui réalisent des recherches généalogiques, sous réserve de leurs besoins et règles de confidentialité.

## 5. Proposition de valeur

Heritage réunit dans un seul espace trois dimensions complémentaires :

- **La généalogie** : qui sont les membres de la famille et quels sont leurs liens ?
- **La mémoire** : quelles histoires, photos et archives racontent leur vie ?
- **La collaboration** : comment les membres peuvent-ils enrichir et vérifier ensemble cette mémoire ?

La valeur du produit ne réside donc pas uniquement dans l'affichage d'un arbre, mais dans la conservation collective d'une histoire familiale.

## 6. Exemple d'utilisation

Une personne crée un espace familial nommé « Famille Rakoto ».

Elle ajoute les informations qu'elle connaît sur ses parents et ses grands-parents, puis crée les relations correspondantes dans l'arbre.

Elle invite ensuite ses frères, sœurs, cousins et autres proches. Un membre ajoute une ancienne photo et un autre raconte un souvenir concernant un ancêtre.

Lorsqu'une date semble incorrecte, un contributeur propose une correction. Un administrateur examine la proposition et décide de l'accepter ou de la refuser.

Au fil du temps, l'espace devient une archive familiale partagée, composée de personnes, de relations, de photos, de documents et de témoignages.

## 7. Résultats attendus

À la fin du projet, Heritage doit offrir :

- Un espace privé pour chaque famille.
- Un arbre généalogique consultable et évolutif.
- Des fiches détaillées pour les personnes.
- Une bibliothèque de souvenirs et de documents.
- Des outils de collaboration entre les membres.
- Une gestion des rôles et des autorisations.
- Un historique des contributions et modifications.

## 8. Principes de conception

### Confidentialité par défaut

Les arbres familiaux ne doivent pas être publics automatiquement. Chaque famille contrôle les accès à ses informations.

### Exactitude et transparence

Une information inconnue doit rester inconnue. L'application doit permettre d'indiquer une source, un degré de certitude ou une note lorsqu'une information est approximative.

### Respect des personnes

Les données des personnes vivantes, particulièrement celles des enfants, doivent bénéficier de protections renforcées. La publication ou le partage de leurs informations doit être encadré.

### Simplicité d'utilisation

L'application doit être utilisable par différentes générations, avec une navigation claire, des formulaires compréhensibles et une interface adaptée aux mobiles.

### Pérennité

Les utilisateurs doivent pouvoir récupérer leurs données dans des formats exploitables afin de ne pas être enfermés dans l'application.

## 9. Technologies envisagées

- **Ionic + Vue 3** : développement de l'application mobile.
- **TypeScript** : structuration et fiabilité du code.
- **MySQL** : stockage relationnel des utilisateurs, familles, personnes, relations et contenus.
- **API backend** : sécurisation des opérations et accès à la base de données.
- **Stockage de fichiers** : conservation des photos, audios, vidéos et documents.
- **Notifications push** : invitations, contributions et événements.

Le choix de MySQL implique un backend (par exemple Node.js avec Express ou NestJS). L'application Ionic ne doit jamais se connecter directement à MySQL ni embarquer les identifiants de la base de données.

## 10. Conclusion

Heritage est un projet de mémoire familiale numérique qui associe généalogie, archivage et collaboration. Il a pour ambition d'aider chaque famille à préserver son histoire, à mieux connaître ses origines et à transmettre ses souvenirs aux générations futures.

**Slogan proposé :** « Une histoire. Des générations. Un héritage. »
