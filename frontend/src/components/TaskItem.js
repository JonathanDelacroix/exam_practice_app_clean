import React, { useState } from "react";

/**
 * Une ligne de la liste des tâches.
 *
 * Le titre est rendu via JSX (`{task.title}`) : React échappe le contenu, un
 * `<script>` saisi s'affiche comme du texte et n'est jamais exécuté. Ne pas
 * utiliser `dangerouslySetInnerHTML` ici.
 *
 * @param {object} props
 * @param {{_id: string, title: string, isCompleted: boolean}} props.task
 * @param {(id: string, changes: object) => Promise<boolean>} props.onUpdate
 *   mise à jour partielle ; renvoie `true` si l'API a accepté
 * @param {(id: string) => void} props.onDelete
 */
const TaskItem = ({ task, onUpdate, onDelete }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  const save = async () => {
    const title = draft.trim();
    if (!title || title === task.title) {
      setDraft(task.title);
      setEditing(false);
      return;
    }
    if (await onUpdate(task._id, { title })) setEditing(false);
  };

  return (
    <li className={`task-item ${task.isCompleted ? "completed" : ""}`}>
      <input
        type="checkbox"
        checked={task.isCompleted}
        aria-label={`Marquer « ${task.title} » comme ${task.isCompleted ? "à faire" : "terminée"}`}
        onChange={() => onUpdate(task._id, { isCompleted: !task.isCompleted })}
      />
      {editing ? (
        <input
          className="edit-input"
          value={draft}
          maxLength={200}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") {
              setDraft(task.title);
              setEditing(false);
            }
          }}
        />
      ) : (
        <span className="task-title" onDoubleClick={() => setEditing(true)} title="Double-cliquer pour modifier">
          {task.title}
        </span>
      )}
      <div className="task-actions">
        {!editing && (
          <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
            Modifier
          </button>
        )}
        <button type="button" className="btn-danger" onClick={() => onDelete(task._id)}>
          Supprimer
        </button>
      </div>
    </li>
  );
};

export default TaskItem;
