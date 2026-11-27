/**
 * @file Utilitaires de validation et de gestion d'erreurs pour les routes.
 * @module middleware/validate
 */
const { validationResult } = require('express-validator');

/**
 * Termine la requête en `400 Bad Request` si une règle express-validator
 * a échoué. Le premier message d'erreur est renvoyé dans `msg`, la liste
 * complète dans `errors`.
 */
function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, msg: e.msg }));
  return res.status(400).json({ msg: errors[0].msg, errors });
}

/**
 * Enveloppe un handler async : toute promesse rejetée est transmise au
 * middleware d'erreur Express (Express 4 ne le fait pas tout seul).
 *
 * @param {Function} fn handler `(req, res, next) => Promise`
 * @returns {import('express').RequestHandler}
 */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Supprime les balises HTML d'une chaîne (défense en profondeur contre le XSS
 * stocké ; React échappe déjà l'affichage côté frontend).
 *
 * @param {string} value
 * @returns {string}
 */
const stripTags = (value) => (typeof value === 'string' ? value.replace(/<[^>]*>/g, '') : value);

module.exports = { handleValidation, asyncHandler, stripTags };
