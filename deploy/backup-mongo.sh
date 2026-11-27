#!/usr/bin/env bash
# Sauvegarde MongoDB d'un environnement. Exemple de cron (chaque nuit à 3 h) :
#   0 3 * * * /opt/task-app/deploy/backup-mongo.sh production >> /var/log/task-backup.log 2>&1
#
# Restauration :
#   gunzip -c backup.archive.gz | docker compose -p task-<env> exec -T mongo mongorestore --archive --drop
set -euo pipefail

ENV_NAME="${1:?Usage: backup-mongo.sh preprod|production}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/task-app/$ENV_NAME}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
cd "$(dirname "$0")/.."

mkdir -p "$BACKUP_DIR"
FILE="$BACKUP_DIR/mongo-$(date +%Y%m%d-%H%M%S).archive.gz"

docker compose -p "task-$ENV_NAME" --env-file "environments/$ENV_NAME.env" \
  exec -T mongo mongodump --archive --db exam_practice_db | gzip > "$FILE"

# Une sauvegarde vide = un échec silencieux : on le signale
[ -s "$FILE" ] || { echo "ERREUR : sauvegarde vide $FILE" >&2; exit 1; }
echo "$(date -Is) sauvegarde OK : $FILE ($(du -h "$FILE" | cut -f1))"

find "$BACKUP_DIR" -name 'mongo-*.archive.gz' -mtime "+$RETENTION_DAYS" -delete

# Copie hors serveur (Scaleway Object Storage, compatible S3) si configurée
if [ -n "${S3_BUCKET:-}" ]; then
  aws s3 cp "$FILE" "s3://$S3_BUCKET/$ENV_NAME/" --endpoint-url "${S3_ENDPOINT:-https://s3.fr-par.scw.cloud}"
fi
