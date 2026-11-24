"use client";

import { useEffect, useMemo, useState } from "react";
import { apiRequest, resourceRequest, Task } from "../lib/api-client";
import LoadingState from "../components/LoadingState";
import SearchField from "../components/SearchField";
import { useConfirm } from "../components/ConfirmProvider";
import { useToast } from "../components/ToastProvider";
import { MAX_TASK_TITLE_LENGTH } from "../lib/input-limits";
import { matchesQuery } from "../lib/search";

export default function TasksPage() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    resourceRequest<Task[]>("tasks")
      .then((result) => {
        if (active) setTasks(result.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setHasLoadError(true);
          toast.error(error instanceof Error ? error.message : "Unable to load tasks.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [toast]);

  const visibleTasks = useMemo(
    () => tasks.filter((task) => matchesQuery(query, task.title)),
    [query, tasks],
  );
  const openCount = tasks.filter((task) => !task.completed).length;

  const addTask = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isMutating) return;

    setIsMutating(true);
    try {
      const result = await resourceRequest<Task>("tasks", {
        method: "POST",
        body: JSON.stringify({ title: trimmed }),
      });
      setTasks((current) => [result.data, ...current]);
      setDraft("");
      toast.success("Task added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add this task.");
    } finally {
      setIsMutating(false);
    }
  };

  const toggleTask = async (task: Task) => {
    if (isMutating || editingId === task.id) return;
    setIsMutating(true);
    try {
      const result = await resourceRequest<Task>("tasks", {
        method: "PATCH",
        body: JSON.stringify({ id: task.id, completed: !task.completed }),
      });
      setTasks((current) => current.map((item) => item.id === task.id ? result.data : item));
      toast.success(result.data.completed ? "Task completed." : "Task marked open.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update this task.");
    } finally {
      setIsMutating(false);
    }
  };

  const startEditing = (task: Task) => {
    setEditingId(task.id);
    setEditingTitle(task.title);
  };

  const saveTitle = async (task: Task) => {
    const trimmed = editingTitle.trim();
    if (!trimmed || isMutating) return;
    if (trimmed === task.title) {
      setEditingId(null);
      return;
    }

    setIsMutating(true);
    try {
      const result = await resourceRequest<Task>("tasks", {
        method: "PATCH",
        body: JSON.stringify({ id: task.id, title: trimmed }),
      });
      setTasks((current) => current.map((item) => item.id === task.id ? result.data : item));
      setEditingId(null);
      toast.success("Task title updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update this task.");
    } finally {
      setIsMutating(false);
    }
  };

  const removeTask = async (task: Task) => {
    if (isMutating) return;
    const confirmed = await confirm({
      title: "Delete task?",
      message: `“${task.title}” will be permanently removed.`,
    });
    if (!confirmed) return;

    setIsMutating(true);
    try {
      await apiRequest(`/api/tasks?id=${encodeURIComponent(task.id)}`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      if (editingId === task.id) setEditingId(null);
      toast.success("Task deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove this task.");
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <section className="workspace-page">
      <header className="workspace-hero">
        <p className="eyebrow">Focus</p>
        <div className="workspace-hero-row">
          <div>
            <h1>Tasks</h1>
            <p className="subtext">Capture priorities, tick them off, and keep titles accurate as plans change.</p>
          </div>
          <div className="workspace-stats">
            <span><strong>{openCount}</strong> open</span>
            <span><strong>{tasks.length}</strong> total</span>
          </div>
        </div>
      </header>

      <div className="workspace-toolbar">
        <form
          className="composer-card composer-card--inline"
          onSubmit={(event) => {
            event.preventDefault();
            addTask();
          }}
        >
          <label className="sr-only" htmlFor="task-input">New task title</label>
          <input
            id="task-input"
            value={draft}
            maxLength={MAX_TASK_TITLE_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add a new task..."
            className="workspace-input"
          />
          <button type="submit" disabled={isMutating} className="primary-btn">
            {isMutating ? "Saving..." : "Add task"}
          </button>
        </form>
        <SearchField
          id="task-search"
          label="Search tasks"
          placeholder="Search tasks..."
          value={query}
          onChange={setQuery}
        />
      </div>

      {isLoading ? (
        <LoadingState label="Loading tasks..." />
      ) : hasLoadError ? null : tasks.length === 0 ? (
        <div className="empty-state">
          <h2>No tasks yet</h2>
          <p>Add your first task to start a focused list.</p>
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="empty-state">
          <h2>No matching tasks</h2>
          <p>Try a different search term.</p>
        </div>
      ) : (
        <div className="workspace-list">
          {visibleTasks.map((task) => (
            <article key={task.id} className={`task-card ${task.completed ? "is-complete" : ""}`}>
              <button
                type="button"
                onClick={() => toggleTask(task)}
                disabled={isMutating}
                className={`task-check ${task.completed ? "is-complete" : ""}`}
                aria-label={task.completed ? "Mark task as open" : "Mark task as complete"}
              >
                {task.completed ? "✓" : ""}
              </button>

              {editingId === task.id ? (
                <form
                  className="task-edit"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveTitle(task);
                  }}
                >
                  <label className="sr-only" htmlFor={`edit-task-${task.id}`}>Edit task title</label>
                  <input
                    id={`edit-task-${task.id}`}
                    value={editingTitle}
                    maxLength={MAX_TASK_TITLE_LENGTH}
                    onChange={(event) => setEditingTitle(event.target.value)}
                    className="workspace-input"
                    autoFocus
                  />
                  <button type="submit" disabled={isMutating} className="primary-btn">Save</button>
                  <button type="button" className="secondary-btn" onClick={() => setEditingId(null)}>Cancel</button>
                </form>
              ) : (
                <div className="task-copy">
                  <p className={task.completed ? "task-title is-complete" : "task-title"}>{task.title}</p>
                  <p className="task-meta">{task.completed ? "Completed" : "Open"}</p>
                </div>
              )}

              {editingId === task.id ? null : (
                <div className="workspace-actions">
                  <button type="button" onClick={() => startEditing(task)} disabled={isMutating} className="ghost-btn">
                    Edit
                  </button>
                  <button type="button" onClick={() => removeTask(task)} disabled={isMutating} className="ghost-btn ghost-btn--danger">
                    Delete
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
