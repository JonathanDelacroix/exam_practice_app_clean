#!/usr/bin/env bash
# Script de déploiement manuel — même logique que .github/workflows/ci.yml.
#
# Usage :
#   ./deploy.sh                 # install + tests + build des images
#   ./deploy.sh --push          # ... + push vers le registre
#   ./deploy.sh --push --up     # ... + (re)démarrage des conteneurs
#
# Variables : REGISTRY (ex. docker.io/monutilisateur), TAG (défaut : hash git ou date)
set -euo pipefail

cd "$(dirname "$0")"

PUSH=false
UP=false
for arg in "$@"; do
  case "$arg" in
    --push) PUSH=true ;;
    --up) UP=true ;;
    *) echo "Option inconnue : $arg" >&2; exit 1 ;;
  esac
done

[ -f .env ] && set -a && . ./.env && set +a
REGISTRY="${REGISTRY:-local}"
TAG="${TAG:-$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)}"
export REGISTRY TAG

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$1"; }

step "1/4 Installation des dépendances"
(cd backend && npm ci)
(cd frontend && npm ci)

step "2/4 Tests et audit de sécurité"
(cd backend && npm test -- --ci && npm audit --omit=dev --audit-level=high)
(cd frontend && CI=true npm test -- --watchAll=false && npm audit --omit=dev --audit-level=high)

step "3/4 Construction des images Docker ($REGISTRY, tag $TAG)"
docker compose build
docker tag "$REGISTRY/task-backend:$TAG" "$REGISTRY/task-backend:latest" 2>/dev/null || true
docker tag "$REGISTRY/task-frontend:$TAG" "$REGISTRY/task-frontend:latest" 2>/dev/null || true

if $PUSH; then
  step "4/4 Envoi des images vers $REGISTRY"
  for img in task-backend task-frontend; do
    docker push "$REGISTRY/$img:$TAG"
    docker push "$REGISTRY/$img:latest"
  done
else
  step "4/4 Push ignoré (ajouter --push)"
fi

if $UP; then
  step "Démarrage des conteneurs"
  docker compose up -d --no-build
  echo "Attente de l'API..."
  for _ in $(seq 1 30); do
    if docker compose exec -T backend wget -qO- http://127.0.0.1:5000/api/health >/dev/null 2>&1; then
      echo "API en bonne santé ✔"
      exit 0
    fi
    sleep 2
  done
  echo "L'API ne répond pas — voir : docker compose logs backend" >&2
  exit 1
fi
