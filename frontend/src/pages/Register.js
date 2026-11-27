import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api";
import { setToken } from "../auth";

/**
 * Valide le formulaire côté client avec les mêmes règles que l'API
 * (`backend/routes/auth.js`), pour un retour immédiat à l'utilisateur.
 * @returns {string} message d'erreur, ou chaîne vide si tout est valide
 */
function validate(username, password, confirm) {
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
    return "Le nom d'utilisateur doit faire 3 à 30 caractères (lettres, chiffres, . _ -)";
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Le mot de passe doit faire au moins 8 caractères avec une lettre et un chiffre";
  }
  if (password !== confirm) return "Les mots de passe ne correspondent pas";
  return "";
}

/**
 * Page d'inscription. Après succès, l'utilisateur est directement connecté
 * (l'API renvoie un token) et redirigé vers ses tâches.
 *
 * @param {object} props
 * @param {() => void} props.onLogin notifie App que l'utilisateur est connecté
 */
const Register = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = username.trim();
    const validationError = validate(name, password, confirm);
    if (validationError) {
      setError(validationError);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/register", { username: name, password });
      setToken(res.data.token);
      onLogin();
      navigate("/tasks", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Inscription impossible"));
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Inscription</h1>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="reg-username">Nom d'utilisateur</label>
          <input
            id="reg-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="reg-password">Mot de passe</label>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="reg-confirm">Confirmer le mot de passe</label>
          <input
            id="reg-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Création..." : "Créer mon compte"}
        </button>
      </form>
      <p className="switch-link">
        Déjà inscrit ? <Link to="/login">Se connecter</Link>
      </p>
    </div>
  );
};

export default Register;
