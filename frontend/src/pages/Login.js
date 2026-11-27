import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../api";
import { setToken } from "../auth";

/**
 * Page de connexion.
 *
 * Avant : un mauvais mot de passe ne produisait qu'un `console.error`, sans
 * aucun retour visible. L'erreur est maintenant affichée, les champs vides
 * sont refusés et l'utilisateur revient sur la page qu'il demandait.
 *
 * @param {object} props
 * @param {() => void} props.onLogin notifie App que l'utilisateur est connecté
 */
const Login = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Veuillez renseigner le nom d'utilisateur et le mot de passe");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/login", { username: username.trim(), password });
      setToken(res.data.token);
      onLogin();
      navigate(location.state?.from || "/tasks", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Connexion impossible"));
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Connexion</h1>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="login-username">Nom d'utilisateur</label>
          <input
            id="login-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="login-password">Mot de passe</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>
      <p className="switch-link">
        Pas encore de compte ? <Link to="/register">Créer un compte</Link>
      </p>
    </div>
  );
};

export default Login;
