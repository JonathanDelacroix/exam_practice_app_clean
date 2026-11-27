/**
 * Gestion du token JWT côté navigateur.
 *
 * Note sécurité : le stockage en localStorage reste lisible par un script
 * injecté (XSS). React échappe l'affichage et le backend filtre le HTML, ce
 * qui limite le risque ; l'étape suivante serait un cookie httpOnly.
 */
const KEY = "token";

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (token) => localStorage.setItem(KEY, token);
export const clearToken = () => localStorage.removeItem(KEY);

/**
 * Indique si un token est présent ET non expiré (lecture du champ `exp`).
 * Avant : un token expiré laissait l'interface en état "connecté".
 * @returns {boolean}
 */
export function hasValidToken() {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}
