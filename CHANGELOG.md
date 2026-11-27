# Journal des évolutions

Toutes les modifications notables du projet sont consignées ici.
Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) — versions : [SemVer](https://semver.org/lang/fr/).
Les identifiants (B1, S1…) renvoient au [rapport détaillé](docs/RAPPORT.md).

## [Non publié]

## [1.1.0] — 2026-11-27

### Sécurité
- **S1** — IDOR corrigé : `PUT` et `DELETE /api/tasks/:id` filtrent sur le propriétaire (`{ _id, user }`) ; une tâche d'autrui renvoie 404.
- **S2** — Secret JWT faible (`secretkey123`) remplacé ; `.env` retiré du suivi (`.gitignore`), ajout de `.env.example` ; refus de démarrer en production avec un secret faible ; algorithme `HS256` imposé à la vérification.
- **S3** — CORS restreint aux origines de `CORS_ORIGINS` (avant : toutes les origines).
- **S4** — `axios` 1.21 et `react-router-dom` 7.18 mis à jour ; `react-scripts` déplacé en devDependencies → `npm audit --omit=dev` : 0 vulnérabilité.
- **S5** — Limitation de débit sur `/api/auth` : 20 tentatives échouées / 15 min / IP (les connexions réussies ne sont pas comptées).
- **S6** — Validation des entrées (`express-validator`), suppression des balises HTML, `sanitizeFilter` Mongoose contre l'injection NoSQL, corps de requête limité à 10 Ko, CSP stricte.
- **S7** — En-têtes de sécurité (`helmet`, nginx), `X-Powered-By` masqué, aucune fuite d'information dans les erreurs 500.
- **S8** — Politique de mot de passe minimale ; protection contre l'énumération des comptes (message et temps de réponse identiques).

### Corrigé
- **B1** — Une tâche ajoutée apparaît immédiatement dans la liste.
- **B2** — Formulaires vides refusés (client + serveur, réponse 400 au lieu de 500).
- **B3** — Messages d'erreur visibles sur la connexion, l'inscription et les tâches.
- **B4** — Token invalide ou expiré : 401 (au lieu de 418) et déconnexion automatique côté client.
- **B5** — Routes protégées (`ProtectedRoute`), redirection après déconnexion.
- **B6** — Ajout de l'interface pour terminer et modifier une tâche.
- **B7** — Identifiant mal formé : 400 au lieu de 500.
- **B8** — Plus de plantage du serveur en cas d'erreur à la signature du JWT.
- **B9** — Erreurs asynchrones gérées (`asyncHandler`, `unhandledRejection`, état d'erreur React).
- **B10** — Mise en page : header en double supprimé, plus de défilement horizontal.
- **B11** — Liens Connexion / Inscription ; connexion automatique après inscription.
- **B12** — Appels Mongoose dépréciés remplacés.

### Ajouté
- Journalisation structurée avec Winston (JSON en production, fichiers avec rotation) et logs HTTP via morgan.
- Sonde `GET /api/health` (état de l'API et de MongoDB) et métriques Prometheus `GET /metrics`.
- Tests automatisés : 26 tests backend (Jest + Supertest), 4 tests frontend.
- Dockerfiles backend et frontend (multi-étapes, non-root), `nginx.conf`, `docker-compose.yml` (MongoDB + API + frontend + profil monitoring).
- Pipeline GitHub Actions (`.github/workflows/ci.yml`) et script `deploy.sh`.
- Configuration de supervision : Prometheus, règles d'alerte, Alertmanager, Grafana (`monitoring/`).
- Documentation : JSDoc sur les routes, middlewares et composants ; `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/MONITORING.md`, `docs/RAPPORT.md`.

### Modifié
- Backend séparé en `app.js` (application testable) et `server.js` (démarrage, arrêt propre sur SIGTERM).
- `POST /api/auth/register` renvoie 201 ; utilisateur existant → 409 ; mauvais identifiants → 401.
- `POST /api/tasks` renvoie 201.
- Le frontend envoie `Authorization: Bearer <token>` (l'en-tête `x-auth-token` reste accepté).
- URL de l'API configurable (`REACT_APP_API_URL`, défaut `/api` + proxy de développement).
- Interface traduite en français, `lang="fr"`.

## [1.0.0]
- Version initiale fournie pour l'exercice.
