/**
 * @file Middleware d'authentification JWT.
 * @module middleware/auth
 */
const jwt = require('jsonwebtoken');

/**
 * Extrait le token de la requête. Accepte l'en-tête standard
 * `Authorization: Bearer <token>` et, pour compatibilité, `x-auth-token`.
 *
 * @param {import('express').Request} req
 * @returns {string|undefined}
 */
function extractToken(req) {
  const header = req.header('authorization');
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  return req.header('x-auth-token');
}

/**
 * Vérifie le JWT et place l'identité de l'utilisateur dans `req.user`.
 * Répond `401 Unauthorized` si le token est absent, invalide ou expiré.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
module.exports = function auth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ msg: 'Authentification requise' });
  }

  try {
    // L'algorithme est imposé pour empêcher les attaques de type "alg: none".
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = decoded.user;
    return next();
  } catch (err) {
    // Correction : 401 au lieu de 418 ("I'm a teapot"), pour que le frontend
    // puisse détecter la session expirée et rediriger vers la connexion.
    const msg = err.name === 'TokenExpiredError' ? 'Session expirée' : 'Token invalide';
    return res.status(401).json({ msg });
  }
};
