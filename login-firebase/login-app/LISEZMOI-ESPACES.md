# Mise à jour : espaces familiaux, personnes, invitations et rôles

1. Dézippez à la racine du projet (remplacez les fichiers existants).
2. Supprimez `src/views/AccueilPage.vue` (n'est plus utilisé).
3. Console Firebase > Firestore Database > Règles : collez `firestore.rules` puis **Publier**.
4. `npm run dev`.

Collections Firestore : users, families, family_members (id = familleId_uid),
family_invitations (id = token), persons.
