import React from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Header.css";

/**
 * Barre de navigation.
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated affiche "Mes tâches / Déconnexion" si vrai,
 *   "Connexion / Inscription" sinon
 * @param {() => void} props.onLogout supprime le token et met à jour l'état global
 */
const Header = ({ isAuthenticated, onLogout }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate("/login"); // avant : l'utilisateur restait sur /tasks après déconnexion
  };

  return (
    <header className="header">
      <span className="brand">Mes Tâches</span>
      <nav>
        <ul className="nav-list">
          {isAuthenticated ? (
            <>
              <li className="nav-item">
                <Link to="/tasks" className="nav-link">Mes Tâches</Link>
              </li>
              <li className="nav-item">
                <button type="button" onClick={handleLogout} className="nav-link nav-button">
                  Déconnexion
                </button>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <Link to="/login" className="nav-link">Connexion</Link>
              </li>
              <li className="nav-item">
                <Link to="/register" className="nav-link">Inscription</Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
};

export default Header;
