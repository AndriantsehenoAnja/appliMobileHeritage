# Heritage — Liste des fonctionnalités

**Version :** 1.0  
**Type de produit :** application mobile de généalogie et de mémoire familiale  
**Technologies envisagées :** Ionic, Vue 3, TypeScript, API backend et MySQL

## 1. Présentation

Heritage permet à une famille de construire et de préserver son histoire dans un espace numérique privé. Les membres peuvent créer un arbre généalogique collaboratif, documenter les personnes et les relations, conserver des photos et des documents, raconter des souvenirs et organiser des événements familiaux.

## 2. Utilisateurs et rôles

- **Propriétaire de la famille** : crée l'espace familial, gère les administrateurs et dispose des droits de gestion principaux.
- **Administrateur** : gère les membres, les personnes, les contenus et les demandes de modification selon les permissions accordées.
- **Éditeur** : ajoute et modifie les fiches et contenus autorisés.
- **Contributeur** : propose des ajouts ou corrections qui peuvent nécessiter une validation.
- **Lecteur** : consulte uniquement les contenus auxquels il a accès.

Un compte utilisateur peut appartenir à plusieurs espaces familiaux, avec un rôle différent dans chacun.

## 3. Fonctionnalités fonctionnelles

### 3.1 Compte et authentification

- Création de compte et connexion.
- Déconnexion et réinitialisation du mot de passe.
- Modification du profil : nom, prénom, photo et coordonnées.
- Gestion des sessions et des appareils connectés.
- Suppression du compte selon une procédure sécurisée.

### 3.2 Espaces familiaux

- Créer un espace familial avec un nom et une description.
- Modifier les informations de l'espace.
- Inviter des membres par e-mail ou lien/code d'invitation.
- Accepter ou refuser une invitation.
- Attribuer, modifier ou retirer un rôle.
- Consulter la liste des membres et leur statut.
- Quitter un espace familial.
- Transférer la propriété selon une procédure contrôlée.

### 3.3 Fiches des personnes

- Ajouter, consulter, modifier et archiver une fiche.
- Enregistrer les noms, prénoms, surnoms et sexe (facultatif).
- Ajouter les dates et lieux de naissance et de décès.
- Ajouter une biographie et une photo de profil.
- Indiquer si une information est approximative ou inconnue.
- Rechercher et filtrer les personnes.
- Associer des photos, documents, événements et témoignages.
- Marquer une fiche comme « à vérifier ».

**Important :** une personne présente dans l'arbre n'a pas nécessairement un compte utilisateur. Les fiches généalogiques et les comptes de connexion sont deux objets distincts.

### 3.4 Arbre généalogique et relations

- Afficher l'arbre par générations.
- Naviguer vers les parents, enfants, frères/sœurs et conjoints.
- Définir une relation entre deux personnes.
- Gérer les relations biologiques, adoptives et autres types de liens.
- Représenter les unions et les séparations si nécessaire.
- Rechercher une personne dans l'arbre.
- Afficher la branche maternelle ou paternelle.
- Calculer le lien de parenté entre deux personnes lorsque les données le permettent.
- Signaler les relations contradictoires ou incomplètes.

Les relations doivent être stockées explicitement. Ne pas déduire automatiquement une filiation uniquement à partir des dates ou des noms.

### 3.5 Albums et photos

- Créer des albums thématiques.
- Ajouter des photos avec légende, date et lieu.
- Associer une photo à une ou plusieurs personnes.
- Ajouter des commentaires.
- Définir la visibilité d'un album.
- Supprimer ou remplacer une photo selon les droits.
- Consulter les photos sous forme de galerie.

### 3.6 Histoires et témoignages

- Rédiger une histoire ou un souvenir.
- Ajouter un titre, un texte, une date et un lieu.
- Associer une histoire à plusieurs personnes.
- Enregistrer et joindre un témoignage audio ou vidéo.
- Définir les personnes autorisées à consulter le contenu.
- Commenter ou proposer une correction.

### 3.7 Événements et chronologie

- Créer des événements : naissance, mariage, réunion, déménagement, commémoration, etc.
- Associer plusieurs personnes à un événement.
- Ajouter une date, un lieu, une description et des médias.
- Afficher une chronologie familiale.
- Créer des événements à venir et envoyer des invitations.
- Gérer les réponses de présence.

### 3.8 Documents et archives

- Ajouter des documents PDF ou images.
- Classer les documents par catégorie.
- Associer un document à une personne ou un événement.
- Ajouter une description et une date.
- Contrôler les droits de consultation et de téléchargement.
- Archiver ou supprimer un document.

### 3.9 Contributions et validation

- Permettre à un contributeur de proposer une nouvelle fiche ou une correction.
- Présenter la valeur actuelle et la valeur proposée.
- Accepter ou refuser une proposition.
- Enregistrer le motif du refus.
- Conserver l'auteur, la date et le résultat de chaque décision.
- Afficher l'historique des modifications.

### 3.10 Notifications et journal d'activité

- Notifier les invitations et leur réponse.
- Signaler les nouvelles contributions.
- Notifier les validations et refus.
- Informer des événements à venir.
- Enregistrer les actions importantes dans un journal.
- Permettre à l'utilisateur de consulter ses notifications.

### 3.11 Recherche, export et sauvegarde

- Recherche par nom, prénom, lieu ou événement.
- Filtres par génération, branche et période.
- Export d'un arbre ou d'une fiche en PDF.
- Export généalogique GEDCOM dans une version ultérieure.
- Export des données personnelles d'un utilisateur.
- Procédure de sauvegarde et de restauration de la base.

## 4. Règles métier essentielles

1. Un espace familial possède au moins un propriétaire.
2. Un utilisateur peut appartenir à plusieurs familles.
3. Une personne généalogique est indépendante d'un compte utilisateur.
4. Une relation relie deux personnes appartenant au même espace familial.
5. Une personne ne doit pas être reliée à elle-même.
6. Les dates inconnues restent nulles ; elles ne doivent pas être inventées.
7. Les personnes vivantes et les enfants bénéficient de paramètres de confidentialité renforcés.
8. Les documents et médias ne doivent être accessibles qu'aux utilisateurs autorisés.
9. Les modifications sensibles doivent être historisées.
10. Les suppressions de personnes et de relations doivent préserver la cohérence de l'arbre.

## 5. Fonctionnalités non incluses dans la première version

- Reconnaissance automatique de personnes sur les photos.
- Recherche automatique d'ancêtres dans des bases externes.
- Tests ADN et rapprochement génétique.
- Réseau social public.
- Publication publique des arbres.
- Paiements et abonnements.

Ces fonctionnalités pourront être étudiées ultérieurement, après validation des besoins et des contraintes de confidentialité.

## 6. Périmètre conseillé pour le MVP

La première version devrait contenir :

- Inscription et connexion.
- Création d'un espace familial.
- Invitations et rôles.
- CRUD des personnes.
- Relations parents/enfants et conjoints.
- Affichage simple de l'arbre.
- Albums et photos.
- Histoires familiales.
- Journal d'activité minimal.

Les événements avancés, les validations complexes, l'export GEDCOM et le mode hors connexion pourront arriver dans les versions suivantes.

## 7. Critères d'acceptation du MVP

- Un utilisateur peut créer un espace familial.
- Il peut inviter un autre utilisateur et lui attribuer un rôle.
- Les membres autorisés peuvent créer et modifier des fiches.
- Les relations sont enregistrées et affichées correctement.
- Les utilisateurs non membres ne peuvent pas accéder à l'espace.
- Les fichiers ne sont pas accessibles par une URL publique non protégée.
- Les actions importantes sont enregistrées.
- Les règles d'accès sont vérifiées côté serveur, et non uniquement dans l'interface mobile.
