import React from "react";
import { Navigate, useLocation } from "react-router-dom";

/**
 * Protège une route : redirige vers `/login` si l'utilisateur n'est pas
 * connecté, en mémorisant la page demandée pour y revenir après connexion.
 *
 * @param {object} props
 * @param {boolean} props.isAuthenticated état de connexion
 * @param {React.ReactNode} props.children page à afficher si connecté
 */
const ProtectedRoute = ({ isAuthenticated, children }) => {
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
};

export default ProtectedRoute;
