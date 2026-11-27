/**
 * @file Point d'entrée du serveur backend : charge la configuration, se
 * connecte à MongoDB, démarre HTTP et gère l'arrêt propre du processus.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const logger = require('./utils/logger');
const { validateEnv } = require('./config/env');

try {
  const { weakSecret } = validateEnv();
  if (weakSecret) logger.warn('JWT_SECRET faible : acceptable en développement uniquement');
} catch (err) {
  logger.error(err.message);
  process.exit(1);
}

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  const server = app.listen(PORT, () => logger.info(`Serveur démarré sur le port ${PORT}`));

  // Arrêt propre (docker stop, redéploiement) : on termine les requêtes en cours.
  const shutdown = (signal) => {
    logger.info(`${signal} reçu, arrêt en cours`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

// Avant : les rejets de promesses non gérés n'étaient ni loggés ni traités.
process.on('unhandledRejection', (reason) => {
  logger.error('Promesse rejetée non gérée', { reason: String(reason) });
});
process.on('uncaughtException', (err) => {
  logger.error('Exception non capturée', { error: err.message, stack: err.stack });
  process.exit(1);
});

start();
