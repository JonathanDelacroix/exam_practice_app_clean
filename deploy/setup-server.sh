#!/usr/bin/env bash
# Préparation sécurisée d'un serveur Ubuntu 24.04 (préprod ou prod) — E22.
# À exécuter UNE fois, en root, sur un serveur neuf :
#   curl -fsSL https://raw.githubusercontent.com/<compte>/<depot>/main/deploy/setup-server.sh | sudo bash -s -- "<clé publique SSH>"
#
# Effets : utilisateur "deploy" (clé SSH uniquement), SSH durci, pare-feu ufw
# (22/80/443), fail2ban, mises à jour de sécurité automatiques, Docker.
set -euo pipefail

PUBKEY="${1:?Usage: setup-server.sh \"ssh-ed25519 AAAA... commentaire\"}"
APP_DIR=/opt/task-app

echo "==> Mises à jour système"
apt-get update -y && apt-get upgrade -y
apt-get install -y ca-certificates curl git ufw fail2ban unattended-upgrades

echo "==> Utilisateur deploy"
id deploy >/dev/null 2>&1 || adduser --disabled-password --gecos "" deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
echo "$PUBKEY" > /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys && chmod 600 /home/deploy/.ssh/authorized_keys

echo "==> Durcissement SSH"
cat > /etc/ssh/sshd_config.d/99-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
MaxAuthTries 3
AllowUsers deploy
EOF
systemctl reload ssh

echo "==> Pare-feu"
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> fail2ban et mises à jour automatiques"
systemctl enable --now fail2ban
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Docker (dépôt officiel)"
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update -y && apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
usermod -aG docker deploy
# Attention : Docker publie ses ports en contournant ufw. C'est pourquoi seuls
# Caddy (80/443) publie sur 0.0.0.0 et tout le reste sur 127.0.0.1.

echo "==> Dossier de l'application"
install -d -o deploy -g deploy "$APP_DIR"

echo
echo "Terminé. Étapes suivantes (en tant que deploy) :"
echo "  git clone <dépôt> $APP_DIR && cd $APP_DIR"
echo "  cp environments/production.env.example environments/production.env && chmod 600 environments/production.env"
echo "  # renseigner les secrets, puis :"
echo "  docker compose -p task-production --env-file environments/production.env --profile https --profile monitoring up -d"
