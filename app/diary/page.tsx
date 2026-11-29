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
  const toast = useToast();
  const { confirm } = useConfirm();
  const composerRef = useRef<HTMLDivElement>(null);

  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    resourceRequest<DiaryEntry[]>("diary")
      .then((result) => {
        if (active) setEntries(result.data);
      })
      .catch((error: unknown) => {
        if (active) {
          setHasLoadError(true);
          toast.error(
            error instanceof Error ? error.message : "Unable to load diary entries.",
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

  const visibleEntries = useMemo(
    () => entries.filter((e) => matchesQuery(query, e.title, e.content)),
    [query, entries],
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
        body: JSON.stringify({
          id: editingId,
          title: trimmedTitle,
          content: trimmedContent,
        }),
      });
      setEntries((current) =>
        editingId
          ? current.map((entry) => (entry.id === editingId ? result.data : entry))
          : [result.data, ...current],
      );
      toast.success(editingId ? "Entry updated." : "Entry added.");
      resetForm();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save this diary entry.",
      );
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
      title: "Delete entry?",
      message: `"${entry.title}" will be permanently removed.`,
    });
    if (!confirmed) return;

    setIsMutating(true);
    try {
      await apiRequest(`/api/diary?id=${encodeURIComponent(entry.id)}`, {
        method: "DELETE",
      });
      setEntries((current) => current.filter((e) => e.id !== entry.id));
      if (editingId === entry.id) resetForm();
      toast.success("Entry deleted.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to remove this entry.",
      );
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <section className="diary-page">
      <header className="page-header">
        <p className="eyebrow">Reflections</p>
        <div className="page-header-row">
          <div>
            <h1>Diary</h1>
            <p className="subtext">
              Capture reflections, wins, and moments that matter.
            </p>
          </div>
          {!isLoading && !hasLoadError && (
            <div className="workspace-stats">
              <span>
                <strong>{entries.length}</strong>{" "}
                {entries.length === 1 ? "entry" : "entries"}
              </span>
            </div>
          )}
        </div>
      </header>

      <div ref={composerRef} className="composer-card diary-composer">
        <label className="sr-only" htmlFor="diary-title">
          Entry title
        </label>
        <input
          id="diary-title"
          value={title}
          maxLength={MAX_DIARY_TITLE_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Entry title"
          className="workspace-input"
        />

        <label className="sr-only" htmlFor="diary-content">
          Entry content
        </label>
        <textarea
          id="diary-content"
          value={content}
          maxLength={MAX_DIARY_CONTENT_LENGTH}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write about your day..."
          className="workspace-input diary-textarea"
          rows={6}
        />

        <div className="composer-actions">
          <button
            type="button"
            onClick={saveEntry}
            disabled={isMutating}
            className="primary-btn"
          >
            {isMutating ? "Saving..." : editingId ? "Save changes" : "Add entry"}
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

      <div className="diary-search-bar">
        <SearchField
          id="diary-search"
          label="Search diary"
          placeholder="Search entries..."
          value={query}
          onChange={setQuery}
        />
      </div>

      {isLoading ? (
        <LoadingState label="Loading diary..." />
      ) : hasLoadError ? null : entries.length === 0 ? (
        <div className="empty-state">
          <h2>No entries yet</h2>
          <p>Add your first diary entry to begin capturing your thoughts.</p>
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="empty-state">
          <h2>No matching entries</h2>
          <p>Try a different search term.</p>
        </div>
      ) : (
        <div className="diary-list">
          {visibleEntries.map((entry) => (
            <article key={entry.id} className="diary-card">
              <div className="diary-card-header">
                <div>
                  <h2>{entry.title}</h2>
                  <p className="diary-card-meta">
                    {new Date(entry.updatedAt).toLocaleString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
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
              </div>
              <p className="diary-card-body">{entry.content}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
