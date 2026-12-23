"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiError, Memory } from "@/lib/memory";
import { formatApiError, formatMemoryDate, TYPE_META } from "./format";
import { StarIcon, TypeIcon } from "./Icons";

interface MemoryCardProps {
  memory: Memory;
  onEdit: (memory: Memory, trigger: HTMLButtonElement | null) => void;
  onDeleted: (memory: Memory) => void;
}

export function MemoryCard({ memory, onEdit, onDeleted }: MemoryCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const editButtonRef = useRef<HTMLButtonElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const wasConfirmingRef = useRef(false);

  useEffect(() => {
    if (confirmingDelete) {
      wasConfirmingRef.current = true;
      cancelButtonRef.current?.focus();
    } else if (wasConfirmingRef.current) {
      wasConfirmingRef.current = false;
      deleteButtonRef.current?.focus();
    }
  }, [confirmingDelete]);

  async function handleConfirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/memories/${memory.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        let message = "Could not delete this memory. Please try again.";
        try {
          const data = (await response.json()) as Partial<ApiError>;
          if (typeof data.error === "string") {
            message = formatApiError(data.error);
          }
        } catch {
          // Keep the plain fallback message when the body is not JSON.
        }
        setDeleteError(message);
        setDeleting(false);
        return;
      }
      onDeleted(memory);
    } catch {
      setDeleteError("Could not reach SunShine. Check that it is still running and try again.");
      setDeleting(false);
    }
  }

  function handleConfirmKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && !deleting) {
      event.stopPropagation();
      setConfirmingDelete(false);
      setDeleteError(null);
    }
  }

  const typeInfo = TYPE_META[memory.type];
  const dateText = formatMemoryDate(memory);

  return (
    <article
      className={`memory-card memory-card--${memory.type}${confirmingDelete ? " is-confirming" : ""}`}
      aria-labelledby={`memory-title-${memory.id}`}
    >
      <div className="memory-card__top">
        <span className="memory-badge">
          <TypeIcon type={memory.type} className="memory-badge__icon" />
          <span>{typeInfo.singular}</span>
        </span>
        <time className="memory-card__date">{dateText}</time>
      </div>

      <h3 className="memory-card__title" id={`memory-title-${memory.id}`}>
        {memory.title}
      </h3>

      {memory.rating !== null && (
        <div
          className="memory-card__rating"
          role="img"
          aria-label={`Rated ${memory.rating} out of 5`}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <StarIcon
              key={value}
              filled={value <= memory.rating!}
              className={`memory-star${value <= memory.rating! ? " is-filled" : ""}`}
            />
          ))}
        </div>
      )}

      {memory.note && <p className="memory-card__note">{memory.note}</p>}

      <div className="memory-card__footer">
        {confirmingDelete ? (
          <div
            className="delete-confirm"
            role="group"
            aria-label={`Confirm deleting ${memory.title}`}
            onKeyDown={handleConfirmKeyDown}
          >
            <p className="delete-confirm__prompt">Are you sure?</p>
            {deleteError && (
              <p className="delete-confirm__error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="delete-confirm__actions">
              <button
                ref={cancelButtonRef}
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={deleting}
                onClick={() => {
                  setConfirmingDelete(false);
                  setDeleteError(null);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? "Deleting..." : "Yes, delete"}
              </button>
            </div>
          </div>
        ) : (
          <div className="memory-card__actions">
            <button
              ref={editButtonRef}
              type="button"
              className="btn-link"
              aria-label={`Edit ${memory.title}`}
              onClick={() => onEdit(memory, editButtonRef.current)}
            >
              Edit
            </button>
            <button
              ref={deleteButtonRef}
              type="button"
              className="btn-link btn-link--danger"
              aria-label={`Delete ${memory.title}`}
              onClick={() => {
                setDeleteError(null);
                setConfirmingDelete(true);
              }}
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
