/**
 * @file Routes CRUD des tâches.
 *
 * Base : `/api/tasks`. Toutes les routes exigent un JWT valide (middleware
 * `auth`) et ne manipulent QUE les tâches de l'utilisateur connecté : chaque
 * requête MongoDB filtre sur `{ _id, user: req.user.id }` (correction IDOR).
 *
 * @module routes/tasks
 */
const express = require('express');
const { body, param } = require('express-validator');
const auth = require('../middleware/auth');
const logger = require('../utils/logger');
const Task = require('../models/Task');
const { handleValidation, asyncHandler, stripTags } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const idRule = param('id').isMongoId().withMessage('Identifiant de tâche invalide');

const titleRule = () =>
  body('title')
    .isString().withMessage('Le titre est obligatoire')
    .customSanitizer(stripTags)
    .trim()
    .notEmpty().withMessage('Le titre ne peut pas être vide')
    .isLength({ max: 200 }).withMessage('Le titre ne peut pas dépasser 200 caractères');

const descriptionRule = body('description')
  .optional({ values: 'null' })
  .isString().withMessage('La description doit être un texte')
  .customSanitizer(stripTags)
  .trim()
  .isLength({ max: 1000 }).withMessage('La description ne peut pas dépasser 1000 caractères');

/**
 * Liste les tâches de l'utilisateur connecté, les plus récentes d'abord.
 *
 * @name GET /api/tasks
 * @header Authorization: Bearer <token>
 * @returns {200} `Task[]`
 * @returns {401} token absent / invalide / expiré
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(tasks);
  })
);

/**
 * Crée une tâche pour l'utilisateur connecté.
 *
 * @name POST /api/tasks
 * @param {string} req.body.title        obligatoire, 1-200 caractères, balises HTML supprimées
 * @param {string} [req.body.description] 1000 caractères max, balises HTML supprimées
 * @returns {201} `Task` créée
 * @returns {400} `{ msg, errors[] }` titre vide ou trop long
 */
router.post(
  '/',
  titleRule(),
  descriptionRule,
  handleValidation,
  asyncHandler(async (req, res) => {
    const { title, description } = req.body;
    const task = await Task.create({ title, description, user: req.user.id });
    res.status(201).json(task);
  })
);

/**
 * Met à jour une tâche de l'utilisateur connecté. Seuls les champs fournis
 * sont modifiés.
 *
 * @name PUT /api/tasks/:id
 * @param {string}  req.params.id            ObjectId de la tâche
 * @param {string}  [req.body.title]
 * @param {string}  [req.body.description]
 * @param {boolean} [req.body.isCompleted]
 * @returns {200} `Task` mise à jour
 * @returns {400} id ou champ invalide
 * @returns {404} tâche inexistante OU appartenant à un autre utilisateur
 *                (on ne révèle pas l'existence des tâches des autres)
 */
router.put(
  '/:id',
  idRule,
  titleRule().optional(),
  descriptionRule,
  body('isCompleted').optional().isBoolean({ strict: true }).withMessage('isCompleted doit être un booléen'),
  handleValidation,
  asyncHandler(async (req, res) => {
    const updates = {};
    ['title', 'description', 'isCompleted'].forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!task) {
      logger.audit('task.update.denied', { userId: req.user.id, taskId: req.params.id, ip: req.ip });
      return res.status(404).json({ msg: 'Tâche introuvable' });
    }
    return res.json(task);
  })
);

/**
 * Supprime une tâche de l'utilisateur connecté.
 *
 * @name DELETE /api/tasks/:id
 * @param {string} req.params.id ObjectId de la tâche
 * @returns {200} `{ msg }`
 * @returns {404} tâche inexistante ou appartenant à un autre utilisateur
 */
router.delete(
  '/:id',
  idRule,
  handleValidation,
  asyncHandler(async (req, res) => {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!task) {
      // Tentative sur une tâche inexistante ou d'un autre utilisateur : tracée (possible IDOR)
      logger.audit('task.delete.denied', { userId: req.user.id, taskId: req.params.id, ip: req.ip });
      return res.status(404).json({ msg: 'Tâche introuvable' });
    }
    logger.audit('task.delete', { userId: req.user.id, taskId: req.params.id, ip: req.ip });
    return res.json({ msg: 'Tâche supprimée', id: req.params.id });
  })
);

module.exports = router;
