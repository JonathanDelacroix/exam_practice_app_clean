import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import "./App.css";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Tasks from "./pages/Tasks";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import { clearToken, hasValidToken } from "./auth";

/**
 * Composant racine : état d'authentification, routage et mise en page.
 *
 * - `/tasks` est protégée par {@link ProtectedRoute}.
 * - `/login` et `/register` redirigent vers `/tasks` si déjà connecté.
 * - L'événement global `auth:logout` (émis par api.js sur une réponse 401)
 *   remet l'interface en état déconnecté.
 */
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(hasValidToken);

  const handleLogin = useCallback(() => setIsAuthenticated(true), []);
  const handleLogout = useCallback(() => {
    clearToken();
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    window.addEventListener("auth:logout", handleLogout);
    return () => window.removeEventListener("auth:logout", handleLogout);
  }, [handleLogout]);

  const guestOnly = (page) => (isAuthenticated ? <Navigate to="/tasks" replace /> : page);

  return (
    <Router>
      <div className="App">
        {/* Correction : Header rend déjà un <header>, il n'est plus imbriqué dans un second. */}
        <Header isAuthenticated={isAuthenticated} onLogout={handleLogout} />
        <main>
          <Routes>
            <Route path="/" element={<Navigate to={isAuthenticated ? "/tasks" : "/login"} replace />} />
            <Route path="/login" element={guestOnly(<Login onLogin={handleLogin} />)} />
            <Route path="/register" element={guestOnly(<Register onLogin={handleLogin} />)} />
            <Route
              path="/tasks"
              element={
                <ProtectedRoute isAuthenticated={isAuthenticated}>
                  <Tasks />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
