/**
 * @file Validation des variables d'environnement au démarrage.
 *
 * L'application refuse de démarrer en production avec une configuration
 * dangereuse (secret JWT absent ou trop faible, comme l'ancien `secretkey123`).
 *
 * @module config/env
 */

const WEAK_SECRETS = ['secret', 'secretkey', 'secretkey123', 'changeme', 'jwtsecret'];

/**
 * Vérifie la configuration et lève une erreur si elle n'est pas utilisable.
 * @throws {Error} si une variable obligatoire est manquante ou invalide
 */
function validateEnv() {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Variables d'environnement manquantes : ${missing.join(', ')}`);
  }

  const secret = process.env.JWT_SECRET;
  const weak = secret.length < 32 || WEAK_SECRETS.includes(secret.toLowerCase());
  if (weak && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET trop faible : 32 caractères aléatoires minimum en production');
  }
  return { weakSecret: weak };
}

module.exports = { validateEnv };
