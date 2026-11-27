/**
 * @file Modèle Mongoose des utilisateurs.
 * @module models/User
 */
const mongoose = require('mongoose');

/**
 * @typedef {Object} User
 * @property {string} username Identifiant unique (3 à 30 caractères)
 * @property {string} password Hash bcrypt du mot de passe (jamais le mot de passe en clair)
 */
const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    password: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

// Le hash ne doit jamais sortir de l'API, même par erreur.
UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', UserSchema);
