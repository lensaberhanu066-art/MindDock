"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { apiRequest, ProjectIdea, resourceRequest } from "../lib/api-client";
import LoadingState from "../components/LoadingState";
import SearchField from "../components/SearchField";
import { useConfirm } from "../components/ConfirmProvider";
import { useToast } from "../components/ToastProvider";
import {
  MAX_NOTE_DESCRIPTION_LENGTH,
  MAX_NOTE_TITLE_LENGTH,
} from "../lib/input-limits";
import { matchesQuery } from "../lib/search";

const LANGUAGE_OPTIONS = [
  "TypeScript",
  "JavaScript",
  "HTML",
  "CSS",
  "Python",
  "Java",
  "C#",
  "C++",
  "Go",
  "Rust",
  "Swift",
  "Kotlin",
];

export default function NotesPage() {
  const toast = useToast();
  const { confirm } = useConfirm();
  const composerRef = useRef<HTMLDivElement>(null);

  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    resourceRequest<ProjectIdea[]>("notes")
      .then((result) => {
        if (active) setIdeas(result.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setHasLoadError(true);
          toast.error(
            error instanceof Error ? error.message : "Unable to load notes.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const visibleIdeas = useMemo(
    () => ideas.filter((idea) => matchesQuery(query, idea.title, idea.description)),
    [query, ideas],
  );

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setLanguage("");
    setEditingId(null);
  };

  const saveIdea = async () => {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedLanguage = language.trim();
    if (!trimmedTitle || !trimmedDescription || !trimmedLanguage || isMutating) return;

    setIsMutating(true);
    try {
      const result = await resourceRequest<ProjectIdea>("notes", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify({
          id: editingId,
          title: trimmedTitle,
          description: trimmedDescription,
          language: trimmedLanguage,
        }),
      });
      setIdeas((current) =>
        editingId
          ? current.map((idea) => (idea.id === editingId ? result.data : idea))
          : [result.data, ...current],
      );
      toast.success(editingId ? "Note updated." : "Note added.");
      resetForm();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save this note.",
      );
    } finally {
      setIsMutating(false);
    }
  };

  const startEditing = (idea: ProjectIdea) => {
    setEditingId(idea.id);
    setTitle(idea.title);
    setDescription(idea.description);
    setLanguage(idea.language);
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const removeIdea = async (idea: ProjectIdea) => {
    if (isMutating) return;
    const confirmed = await confirm({
      title: "Delete note?",
      message: `"${idea.title}" will be permanently removed.`,
    });
    if (!confirmed) return;

    setIsMutating(true);
    try {
      await apiRequest(`/api/notes?id=${encodeURIComponent(idea.id)}`, {
        method: "DELETE",
      });
      setIdeas((current) => current.filter((i) => i.id !== idea.id));
      if (editingId === idea.id) resetForm();
      toast.success("Note deleted.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to remove this note.",
      );
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <section className="notes-page">
      <header className="page-header">
        <p className="eyebrow">Ideas</p>
        <div className="page-header-row">
          <div>
            <h1>Notes</h1>
            <p className="subtext">
              Capture an idea, describe it clearly, and pick a language.
            </p>
          </div>
          {!isLoading && !hasLoadError && (
            <div className="workspace-stats">
              <span>
                <strong>{ideas.length}</strong>{" "}
                {ideas.length === 1 ? "note" : "notes"}
              </span>
            </div>
          )}
        </div>
      </header>

      <div ref={composerRef} className="composer-card notes-composer">
        <label className="sr-only" htmlFor="idea-title">
          Project idea title
        </label>
        <input
          id="idea-title"
          value={title}
          maxLength={MAX_NOTE_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Project idea"
          className="workspace-input"
        />

        <label className="sr-only" htmlFor="idea-description">
          Project description
        </label>
        <textarea
          id="idea-description"
          value={description}
          maxLength={MAX_NOTE_DESCRIPTION_LENGTH}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe the project..."
          className="workspace-input diary-textarea"
          rows={5}
        />

        <label className="sr-only" htmlFor="idea-language">
          Programming language
        </label>
        <select
          id="idea-language"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className="workspace-input workspace-select"
        >
          <option value="">Select a language</option>
          {LANGUAGE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>

        <div className="composer-actions">
          <button
            type="button"
            onClick={saveIdea}
            disabled={isMutating}
            className="primary-btn"
          >
            {isMutating ? "Saving..." : editingId ? "Save note" : "Add note"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={isMutating}
              className="secondary-btn"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="notes-search-bar">
        <SearchField
          id="notes-search"
          label="Search notes"
          placeholder="Search notes..."
          value={query}
          onChange={setQuery}
        />
      </div>

      {isLoading ? (
        <LoadingState label="Loading notes..." />
      ) : hasLoadError ? null : ideas.length === 0 ? (
        <div className="empty-state">
          <h2>No notes yet</h2>
          <p>Add your first project idea to start planning.</p>
        </div>
      ) : visibleIdeas.length === 0 ? (
        <div className="empty-state">
          <h2>No matching notes</h2>
          <p>Try a different search term.</p>
        </div>
      ) : (
        <div className="notes-grid">
          {visibleIdeas.map((idea) => (
            <article key={idea.id} className="note-card">
              <div className="note-card-header">
                <h2>{idea.title}</h2>
                <div className="note-card-actions">
                  <button
                    type="button"
                    onClick={() => startEditing(idea)}
                    disabled={isMutating}
                    className="ghost-btn"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeIdea(idea)}
                    disabled={isMutating}
                    className="ghost-btn ghost-btn--danger"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <span className="note-card-tag">{idea.language}</span>
              <p className="note-card-body">{idea.description}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
