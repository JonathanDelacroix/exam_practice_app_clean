import React from "react";

/** Pied de page. L'année est calculée (avant : "2025" codé en dur). */
const Footer = () => (
  <footer>
    <p>&copy; {new Date().getFullYear()} Application Mes Tâches</p>
  </footer>
);

export default Footer;
