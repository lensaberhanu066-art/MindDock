"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { apiRequest, DiaryEntry, resourceRequest } from "../lib/api-client";
import LoadingState from "../components/LoadingState";
import SearchField from "../components/SearchField";
import { useConfirm } from "../components/ConfirmProvider";
import { useToast } from "../components/ToastProvider";
import { MAX_DIARY_CONTENT_LENGTH, MAX_DIARY_TITLE_LENGTH } from "../lib/input-limits";
import { matchesQuery } from "../lib/search";

export default function DiaryPage() {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [query, setQuery] = useState("");

  const { confirm } = useConfirm();
  const toast = useToast();

  const composerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    resourceRequest<DiaryEntry[]>("diary")
      .then((result) => {
        if (active) setEntries(result.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setHasLoadError(true);
          toast.error(error instanceof Error ? error.message : "Unable to load diary entries.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [toast]);

  const filteredEntries = useMemo(
    () => entries.filter((entry) => matchesQuery(query, entry.title, entry.content)),
    [entries, query]
  );

  const resetForm = () => {
    setTitle("");
    setContent("");
    setEditingId(null);
  };

  const saveEntry = async () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent || isMutating) return;

    setIsMutating(true);
    try {
      const result = await resourceRequest<DiaryEntry>("diary", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify({ id: editingId, title: trimmedTitle, content: trimmedContent }),
      });
      setEntries((current) =>
        editingId
          ? current.map((entry) => (entry.id === editingId ? result.data : entry))
          : [result.data, ...current]
      );
      toast.success(editingId ? "Entry updated." : "Entry added.");
      resetForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save this diary entry.");
    } finally {
      setIsMutating(false);
    }
  };

  const startEditing = (entry: DiaryEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const removeEntry = async (entry: DiaryEntry) => {
    if (isMutating) return;
    const confirmed = await confirm({
      title: "Delete diary entry?",
      message: `“${entry.title}” will be permanently removed.`,
      confirmLabel: "Delete",
    });
    if (!confirmed) return;

    setIsMutating(true);
    try {
      await apiRequest(`/api/diary?id=${encodeURIComponent(entry.id)}`, { method: "DELETE" });
      setEntries((current) => current.filter((item) => item.id !== entry.id));
      if (editingId === entry.id) resetForm();
      toast.success("Entry deleted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to remove this diary entry.");
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="diary-page">
      {/* Hero header */}
      <div className="workspace-hero">
        <div className="workspace-hero-row">
          <div>
            <p className="eyebrow">Personal</p>
            <h1>Diary</h1>
            <p className="subtext">
              Capture reflections, wins, and moments that matter in one place.
            </p>
          </div>
          <div className="workspace-stats">
            <span>{entries.length}</span>
            <label>{entries.length === 1 ? "entry" : "entries"}</label>
          </div>
        </div>
      </div>

      {/* Composer */}
      <div className="diary-composer" ref={composerRef}>
        <label className="sr-only" htmlFor="diary-title">Entry title</label>
        <input
          id="diary-title"
          value={title}
          maxLength={MAX_DIARY_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Entry title"
          className="workspace-input"
        />

        <label className="sr-only" htmlFor="diary-content">Entry content</label>
        <textarea
          id="diary-content"
          value={content}
          maxLength={MAX_DIARY_CONTENT_LENGTH}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write about your day…"
          className="workspace-input"
          rows={6}
        />

        <div className="workspace-actions">
          <button
            type="button"
            onClick={saveEntry}
            disabled={isMutating || !title.trim() || !content.trim()}
            className="primary-btn"
          >
            {isMutating ? "Saving…" : editingId ? "Save changes" : "Add entry"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={isMutating}
              className="ghost-btn"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Search bar */}
      <div className="diary-search-bar">
        <SearchField
          id="diary-search"
          value={query}
          onChange={setQuery}
          placeholder="Search entries…"
          label="Search diary entries"
        />
      </div>

      {/* Entry list */}
      {isLoading ? (
        <LoadingState label="Loading diary…" />
      ) : hasLoadError ? null : filteredEntries.length === 0 ? (
        <div className="empty-state">
          {query
            ? "No entries match your search."
            : "No diary entries yet. Add your first entry to get started."}
        </div>
      ) : (
        <div className="diary-list">
          {filteredEntries.map((entry) => (
            <article key={entry.id} className="diary-card">
              <div className="diary-card-header">
                <h2>{entry.title}</h2>
                <p className="diary-card-meta">
                  {new Date(entry.updatedAt).toLocaleString()}
                </p>
              </div>
              <p className="diary-card-body">{entry.content}</p>
              <div className="diary-card-actions">
                <button
                  type="button"
                  onClick={() => startEditing(entry)}
                  disabled={isMutating}
                  className="ghost-btn"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => removeEntry(entry)}
                  disabled={isMutating}
                  className="ghost-btn ghost-btn--danger"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
