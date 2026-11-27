/**
 * @file Routes d'authentification : inscription et connexion.
 *
 * Base : `/api/auth` — limitée en débit (voir `app.js`) contre le brute-force.
 *
 * @module routes/auth
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const logger = require('../utils/logger');
const { handleValidation, asyncHandler } = require('../middleware/validate');

const router = express.Router();

// Hash factice : comparé quand l'utilisateur n'existe pas, pour que le temps
// de réponse ne révèle pas si un nom d'utilisateur est inscrit.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

/**
 * Signe un JWT pour l'utilisateur.
 * @param {string} userId
 * @returns {string} token signé (HS256), durée de vie `JWT_EXPIRES_IN` (1 h par défaut)
 */
function signToken(userId) {
  return jwt.sign({ user: { id: userId } }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });
}

const usernameRule = body('username')
  .isString().withMessage("Le nom d'utilisateur est obligatoire")
  .trim()
  .isLength({ min: 3, max: 30 }).withMessage("Le nom d'utilisateur doit faire entre 3 et 30 caractères")
  .matches(/^[a-zA-Z0-9_.-]+$/).withMessage("Le nom d'utilisateur ne peut contenir que lettres, chiffres, . _ -");

/**
 * Inscrit un nouvel utilisateur.
 *
 * @name POST /api/auth/register
 * @param {string} req.body.username 3 à 30 caractères `[a-zA-Z0-9_.-]`
 * @param {string} req.body.password 8 à 128 caractères, au moins une lettre et un chiffre
 * @returns {201} `{ token }` — l'utilisateur est directement connecté
 * @returns {400} `{ msg, errors[] }` — champ manquant ou invalide
 * @returns {409} `{ msg }` — nom d'utilisateur déjà pris
 * @example
 * curl -X POST http://localhost:5000/api/auth/register \
 *   -H "Content-Type: application/json" \
 *   -d '{"username":"alice","password":"motdepasse1"}'
 */
router.post(
  '/register',
  usernameRule,
  body('password')
    .isString().withMessage('Le mot de passe est obligatoire')
    .isLength({ min: 8, max: 128 }).withMessage('Le mot de passe doit faire au moins 8 caractères')
    .matches(/[A-Za-z]/).withMessage('Le mot de passe doit contenir au moins une lettre')
    .matches(/\d/).withMessage('Le mot de passe doit contenir au moins un chiffre'),
  handleValidation,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    if (await User.findOne({ username })) {
      return res.status(409).json({ msg: "Ce nom d'utilisateur est déjà pris" });
    }

    const hash = await bcrypt.hash(password, 10);
    let user;
    try {
      user = await User.create({ username, password: hash });
    } catch (err) {
      // Deux inscriptions simultanées : l'index unique MongoDB tranche.
      if (err.code === 11000) {
        return res.status(409).json({ msg: "Ce nom d'utilisateur est déjà pris" });
      }
      throw err;
    }

    logger.audit('auth.register', { userId: user.id, username, ip: req.ip });
    return res.status(201).json({ token: signToken(user.id) });
  })
);

/**
 * Authentifie un utilisateur et renvoie un JWT.
 *
 * Le message d'erreur reste volontairement identique que le compte existe ou
 * non (anti-énumération des comptes) ; le frontend l'affiche clairement.
 *
 * @name POST /api/auth/login
 * @param {string} req.body.username
 * @param {string} req.body.password
 * @returns {200} `{ token }`
 * @returns {400} `{ msg }` — champ manquant
 * @returns {401} `{ msg }` — identifiants incorrects
 */
router.post(
  '/login',
  body('username').isString().trim().notEmpty().withMessage("Le nom d'utilisateur est obligatoire"),
  body('password').isString().notEmpty().withMessage('Le mot de passe est obligatoire'),
  handleValidation,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

    if (!user || !isMatch) {
      logger.audit('auth.login.failure', { username, ip: req.ip, reason: user ? 'bad_password' : 'unknown_user' });
      return res.status(401).json({ msg: "Nom d'utilisateur ou mot de passe incorrect" });
    }

    logger.audit('auth.login.success', { userId: user.id, ip: req.ip });
    return res.json({ token: signToken(user.id) });
  })
);

module.exports = router;
