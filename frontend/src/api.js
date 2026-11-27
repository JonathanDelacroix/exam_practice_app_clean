/**
 * Client HTTP de l'application (axios).
 *
 * - L'URL de l'API vient de `REACT_APP_API_URL` (injectée au build), ce qui
 *   permet d'avoir une URL par environnement (dev, préprod, prod). Par défaut
 *   `/api` : en dev le proxy de CRA (`"proxy"` du package.json) redirige vers
 *   le backend, en prod nginx fait de même → pas d'appel cross-origin.
 * - Le token JWT est ajouté automatiquement à chaque requête.
 * - Une réponse 401 (token expiré/invalide) déconnecte l'utilisateur.
 */
import axios from "axios";
import { getToken, clearToken } from "./auth";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "/api",
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && !isAuthCall) {
      clearToken();
      window.dispatchEvent(new Event("auth:logout"));
    }
    return Promise.reject(error);
  }
);

/**
 * Transforme une erreur axios en message lisible pour l'utilisateur.
 * @param {unknown} err erreur levée par axios
 * @param {string} fallback message par défaut
 * @returns {string}
 */
export function errorMessage(err, fallback = "Une erreur est survenue") {
  if (err?.response?.data?.msg) return err.response.data.msg;
  if (err?.code === "ECONNABORTED" || !err?.response) {
    return "Serveur injoignable, vérifiez votre connexion";
  }
  return fallback;
}

export default api;
