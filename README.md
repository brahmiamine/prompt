# Prompts

Bibliothèque personnelle de prompts pour agents IA : catégories, éditeur Markdown, recherche avancée, copie en un clic.
En ligne : https://prompt.clubika.com

Next.js (App Router, Server Actions) et MariaDB. Accès protégé par un mot de passe.

## Développement

```bash
npm ci
cp server/.env.example .env.local   # renseigner la base et APP_PASSWORD_HASH
npm run dev
npm test && npm run typecheck
```

Générer l'empreinte du mot de passe : `node scripts/hash-password.ts 'mot de passe'`.

## Déploiement (VPS)

```bash
new-app-db prompt                  # base et utilisateur MariaDB
cp server/.env.example server/.env # puis renseigner
cd server && docker compose up -d --build
```

Caddy relaie `prompt.clubika.com` vers `prompt-api:8080`. Santé : `/api/health`.
`~/deploy/auto-deploy.sh` redéploie à chaque nouveau commit sur `main`.

Les tables sont créées au premier accès (`src/lib/db.ts`). Changer le mot de passe ferme toutes les sessions.
