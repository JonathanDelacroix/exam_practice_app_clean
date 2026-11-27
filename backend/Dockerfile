# ---- Image de production du backend (API Express) ----
FROM node:24-alpine

ENV NODE_ENV=production
WORKDIR /app

# Dépendances d'abord (cache Docker), sans les devDependencies (jest...)
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --chown=node:node . .
RUN mkdir -p /app/logs && chown node:node /app/logs

# Ne pas tourner en root dans le conteneur
USER node

EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-5000}/api/health" || exit 1

CMD ["node", "server.js"]
