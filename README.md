# Prompts

Bibliothèque de prompts pour agents IA : catégories, éditeur Markdown, recherche avancée, copie en un clic,
import et export `.md` / `.txt` (`.zip` à partir de deux prompts), thèmes clair et sombre.
En ligne : https://prompt.clubika.com

Next.js (App Router, Server Actions), NextAuth (e-mail + mot de passe), MariaDB, SMTP.
Plusieurs utilisateurs : chaque prompt et chaque catégorie appartient à son compte.

## Développement

```bash
npm ci
cp server/.env.example .env.local   # NEXTAUTH_URL=http://localhost:3000
npm run dev
npm test && npm run typecheck
```

## Déploiement (VPS)

```bash
new-app-db prompt                  # base et utilisateur MariaDB
cp server/.env.example server/.env # puis renseigner (SMTP : fichier partagé du serveur)
cd server && docker compose up -d --build
```

Caddy relaie `prompt.clubika.com` vers `prompt-api:8080`. Santé : `/api/health`.
`~/deploy/auto-deploy.sh` redéploie à chaque nouveau commit sur `main`.

Les tables sont créées au premier accès (`src/lib/db.ts`). Depuis la version sans comptes, renseigner
`MIGRATION_OWNER_EMAIL` puis utiliser « Mot de passe oublié » avec cette adresse pour récupérer ses prompts.
Un changement de mot de passe ferme toutes les sessions du compte.
