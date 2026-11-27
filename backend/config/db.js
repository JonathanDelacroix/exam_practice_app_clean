/**
 * @file Connexion à MongoDB via Mongoose.
 * @module config/db
 */
const mongoose = require('mongoose');
const logger = require('../utils/logger');

// Protection contre l'injection NoSQL : Mongoose neutralise les opérateurs
// ($ne, $gt...) injectés dans les filtres de requête.
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

/**
 * Ouvre la connexion MongoDB. Arrête le processus si la connexion échoue
 * (l'orchestrateur — Docker, Kubernetes — redémarrera le conteneur).
 *
 * @param {string} [uri=process.env.MONGO_URI] Chaîne de connexion
 * @returns {Promise<void>}
 */
const connectDB = async (uri = process.env.MONGO_URI) => {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    logger.info('MongoDB connecté');
  } catch (err) {
    logger.error('Connexion MongoDB impossible', { error: err.message });
    process.exit(1);
  }

  mongoose.connection.on('disconnected', () => logger.warn('MongoDB déconnecté'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnecté'));
};

module.exports = connectDB;
