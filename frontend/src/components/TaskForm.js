import React, { useState } from "react";
import api, { errorMessage } from "../api";

const MAX_TITLE = 200;

/**
 * Formulaire d'ajout de tâche.
 *
 * Corrections apportées :
 * - un titre vide (ou composé d'espaces) n'est plus envoyé ;
 * - les erreurs serveur sont affichées sous le champ au lieu d'être
 *   seulement écrites dans la console ;
 * - le bouton est désactivé pendant l'envoi (évite les doubles soumissions).
 *
 * @param {object} props
 * @param {(task: object) => void} props.addTask appelé avec la tâche créée
 *   renvoyée par l'API, pour l'ajouter immédiatement à la liste
 */
const TaskForm = ({ addTask }) => {
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Le titre ne peut pas être vide");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await api.post("/tasks", { title: trimmed });
      addTask(res.data);
      setTitle("");
    } catch (err) {
      setError(errorMessage(err, "Impossible d'ajouter la tâche"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form-group" noValidate>
      <input
        type="text"
        placeholder="Ajouter une tâche ..."
        aria-label="Titre de la nouvelle tâche"
        value={title}
        maxLength={MAX_TITLE}
        onChange={(e) => {
          setTitle(e.target.value);
          if (error) setError("");
        }}
      />
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="btn" style={{ marginTop: "10px" }} disabled={submitting}>
        {submitting ? "Ajout..." : "Ajouter Tâche"}
      </button>
    </form>
  );
};

export default TaskForm;
