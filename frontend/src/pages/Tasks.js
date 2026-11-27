import React, { useState, useEffect } from "react";
import api, { errorMessage } from "../api";
import TaskForm from "../components/TaskForm";
import TaskItem from "../components/TaskItem";

/**
 * Page "Mes Tâches" : liste, ajout, modification, complétion et suppression.
 *
 * Corrections apportées :
 * - `addTask` était vide : la tâche créée n'apparaissait qu'après un
 *   rafraîchissement. Elle est maintenant ajoutée en tête de liste.
 * - Le chargement initial n'avait pas de try/catch (promesse rejetée non
 *   gérée + écran vide) : on affiche un état de chargement et l'erreur.
 * - Les mises à jour d'état utilisent la forme fonctionnelle
 *   `setTasks(prev => ...)` pour ne pas travailler sur une liste périmée.
 * - La route PUT existait sans aucune interface : on peut maintenant cocher
 *   une tâche comme terminée et modifier son titre.
 */
const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/tasks")
      .then((res) => !cancelled && setTasks(res.data))
      .catch((err) => !cancelled && setError(errorMessage(err, "Impossible de charger les tâches")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const addTask = (task) => setTasks((prev) => [task, ...prev]);

  /** Envoie une mise à jour partielle et remplace la tâche dans la liste. */
  const updateTask = async (id, changes) => {
    setError("");
    try {
      const res = await api.put(`/tasks/${id}`, changes);
      setTasks((prev) => prev.map((t) => (t._id === id ? res.data : t)));
      return true;
    } catch (err) {
      setError(errorMessage(err, "Impossible de modifier la tâche"));
      return false;
    }
  };

  const deleteTask = async (id) => {
    setError("");
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((task) => task._id !== id));
    } catch (err) {
      setError(errorMessage(err, "Impossible de supprimer la tâche"));
    }
  };

  const remaining = tasks.filter((t) => !t.isCompleted).length;

  return (
    <div className="container">
      <h1>Mes Tâches</h1>
      <TaskForm addTask={addTask} />
      {error && <p className="error" role="alert">{error}</p>}
      {loading ? (
        <p className="muted">Chargement...</p>
      ) : tasks.length === 0 ? (
        <p className="muted">Aucune tâche pour le moment.</p>
      ) : (
        <>
          <p className="muted">
            {remaining} tâche{remaining > 1 ? "s" : ""} restante{remaining > 1 ? "s" : ""} sur {tasks.length}
          </p>
          <ul className="task-list">
            {tasks.map((task) => (
              <TaskItem key={task._id} task={task} onUpdate={updateTask} onDelete={deleteTask} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default Tasks;
