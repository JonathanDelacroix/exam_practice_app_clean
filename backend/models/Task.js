/**
 * @file Modèle Mongoose des tâches.
 * @module models/Task
 */
const mongoose = require('mongoose');

/**
 * @typedef {Object} Task
 * @property {ObjectId} user        Propriétaire de la tâche (référence User)
 * @property {string}   title       Titre (1 à 200 caractères)
 * @property {string}   [description] Description libre (1000 caractères max)
 * @property {boolean}  isCompleted État de la tâche
 * @property {Date}     createdAt   Date de création
 */
const TaskSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true, // toutes les requêtes filtrent par utilisateur
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000,
  },
  isCompleted: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Task', TaskSchema);
