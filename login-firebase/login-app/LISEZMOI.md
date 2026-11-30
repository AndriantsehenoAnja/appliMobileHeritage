# Login Firebase — Ionic + Vue

Application minimale : une page de connexion (connexion, inscription, mot de passe oublié)
reliée à **Firebase Authentication**, plus une page d'accueil protégée.

## 1. Configurer Firebase
1. Console Firebase (https://console.firebase.google.com) > créer un projet.
2. **Authentication** > *Méthode de connexion* > activer **E-mail/Mot de passe**.
3. **Paramètres du projet** > *Vos applications* > ajouter une application **Web** (`</>`) et copier la configuration.
4. `cp .env.example .env` puis coller les valeurs dans `.env`.
5. Authentication > *Paramètres* > *Domaines autorisés* : `localhost` est déjà présent (ajoutez votre domaine en production).

## 2. Lancer
```
npm install
npm run dev        # http://localhost:8100
```

## 3. Android (optionnel)
```
npm run build
npx cap add android
npx cap sync
npx cap open android
```

## Structure
- `src/firebase/config.ts` : initialisation Firebase (lit le `.env`)
- `src/composables/useAuth.ts` : connexion, inscription, reset, déconnexion, état de session
- `src/router/index.ts` : garde de navigation (`/accueil` exige d'être connecté)
- `src/views/LoginPage.vue` / `AccueilPage.vue`
