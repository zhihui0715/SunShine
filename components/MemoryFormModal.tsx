"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { MEMORY_TYPES, type ApiError, type Memory, type MemoryType } from "@/lib/memory";
import { formatApiError, MONTH_NAMES, parseNumericField, TYPE_META } from "./format";
import { CloseIcon, StarIcon, TypeIcon } from "./Icons";

interface MemoryFormModalProps {
  mode: "add" | "edit";
  initialMemory: Memory | null;
  defaultType?: MemoryType;
  onClose: () => void;
  onSaved: (memory: Memory, mode: "add" | "edit") => void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function MemoryFormModal({
  mode,
  initialMemory,
  defaultType = "movie",
  onClose,
  onSaved,
}: MemoryFormModalProps) {
  const headingId = useId();
  const titleId = useId();
  const yearId = useId();
  const monthId = useId();
  const dayId = useId();
  const dateHintId = useId();
  const noteId = useId();
  const errorId = useId();
  const discardId = useId();

  const currentYear = new Date().getFullYear();

  const [title, setTitle] = useState(() => initialMemory?.title ?? "");
  const [type, setType] = useState<MemoryType>(() => initialMemory?.type ?? defaultType);
  const [year, setYear] = useState(() =>
    initialMemory ? String(initialMemory.year) : String(currentYear),
  );
  const [month, setMonth] = useState(() =>
    initialMemory?.month !== null && initialMemory?.month !== undefined
      ? String(initialMemory.month)
      : "",
  );
  const [day, setDay] = useState(() =>
    initialMemory?.day !== null && initialMemory?.day !== undefined
      ? String(initialMemory.day)
      : "",
  );
  const [rating, setRating] = useState<number | null>(() => initialMemory?.rating ?? null);
  const [note, setNote] = useState(() => initialMemory?.note ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const discardRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const keepEditingRef = useRef<HTMLButtonElement>(null);
  const editingFocusRef = useRef<HTMLElement | null>(null);

  // What the form held when it opened, so putting a value back counts as unchanged.
  const values = JSON.stringify([title, type, year, month, day, rating, note]);
  const [openingValues] = useState(values);
  const hasChanges = values !== openingValues;

  const requestClose = useCallback(() => {
    if (submitting) return;
    if (!hasChanges) {
      onClose();
      return;
    }
    const active = document.activeElement;
    editingFocusRef.current =
      active instanceof HTMLElement && dialogRef.current?.contains(active)
        ? active
        : titleInputRef.current;
    setConfirmingDiscard(true);
  }, [submitting, hasChanges, onClose]);

  const keepEditing = useCallback(() => {
    setConfirmingDiscard(false);
  }, []);

  // The form is inert while the question shows, so move focus once that has changed.
  useEffect(() => {
    if (confirmingDiscard) {
      keepEditingRef.current?.focus();
    } else if (editingFocusRef.current) {
      editingFocusRef.current.focus();
      editingFocusRef.current = null;
    }
  }, [confirmingDiscard]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    titleInputRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        // Escape can also cancel an unfinished word in Chinese or Japanese input.
        if (event.isComposing) return;
        event.preventDefault();
        // Holding Escape down must not flick the question open and shut.
        if (event.repeat) return;
        if (confirmingDiscard) {
          keepEditing();
        } else {
          requestClose();
        }
        return;
      }

      const container = confirmingDiscard ? discardRef.current : dialogRef.current;
      if (event.key === "Tab" && container) {
        const focusable = Array.from(
          container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !container.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmingDiscard, keepEditing, requestClose]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError(null);

    const parsedYear = parseNumericField(year);
    const parsedMonth = month === "" ? null : parseNumericField(month);
    const parsedDay = day.trim() === "" ? null : parseNumericField(day);

    // Explicit nulls ensure clearing any optional field when editing really clears it.
    const payload = {
      title,
      type,
      year: parsedYear,
      month: parsedMonth,
      day: parsedDay,
      rating: rating ?? null,
      note: note.trim() === "" ? null : note,
    };

    const isEdit = mode === "edit" && initialMemory !== null;
    const url = isEdit ? `/api/memories/${initialMemory.id}` : "/api/memories";
    const method = isEdit ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let message = "Could not save this memory. Please check your entries and try again.";
        try {
          const data = (await response.json()) as Partial<ApiError>;
          if (typeof data.error === "string") {
            message = formatApiError(data.error);
          }
        } catch {
          // Keep the plain fallback message.
        }
        setError(message);
        setSubmitting(false);
        return;
      }

      const saved = (await response.json()) as Memory;
      onSaved(saved, mode);
    } catch {
      setError("Could not reach SunShine. Check that it is still running and try again.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          // Stop the click from moving focus off the form.
          event.preventDefault();
          requestClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal"
        inert={confirmingDiscard}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-describedby={error ? errorId : undefined}
      >
        <div className="modal__header">
          <h2 id={headingId} className="modal__title">
            {mode === "edit" ? "Edit memory" : "Add a memory"}
          </h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close form"
            disabled={submitting}
            onClick={requestClose}
          >
            <CloseIcon />
          </button>
        </div>

        <form className="memory-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor={titleId} className="field__label">
              Title
            </label>
            <input
              ref={titleInputRef}
              id={titleId}
              name="title"
              type="text"
              className="field__control"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Spirited Away"
              autoComplete="off"
            />
          </div>

          <fieldset className="field">
            <legend className="field__label">Type</legend>
            <div className="type-picker">
              {MEMORY_TYPES.map((option) => (
                <label
                  key={option}
                  className={`type-picker__option${type === option ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="type"
                    value={option}
                    checked={type === option}
                    onChange={() => setType(option)}
                    className="sr-only"
                  />
                  <TypeIcon type={option} className="type-picker__icon" />
                  <span>{TYPE_META[option].singular}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="date-row">
            <div className="field date-row__year">
              <label htmlFor={yearId} className="field__label">
                Year
              </label>
              <input
                id={yearId}
                name="year"
                type="text"
                inputMode="numeric"
                className="field__control field__control--num"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                placeholder={String(currentYear)}
                aria-describedby={dateHintId}
              />
            </div>

            <div className="field date-row__month">
              <label htmlFor={monthId} className="field__label">
                Month <span className="field__optional">(optional)</span>
              </label>
              <select
                id={monthId}
                name="month"
                className="field__control"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                aria-describedby={dateHintId}
              >
                <option value="">None (year only)</option>
                {MONTH_NAMES.map((name, index) => (
                  <option key={name} value={String(index + 1)}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field date-row__day">
              <label htmlFor={dayId} className="field__label">
                Day <span className="field__optional">(optional)</span>
              </label>
              <input
                id={dayId}
                name="day"
                type="text"
                inputMode="numeric"
                className="field__control field__control--num"
                value={day}
                onChange={(event) => setDay(event.target.value)}
                placeholder="Day"
                aria-describedby={dateHintId}
              />
            </div>
          </div>
          <p id={dateHintId} className="field__hint">
            Leave month and day blank for a year-only memory.
          </p>

          <fieldset className="field">
            <legend className="field__label">
              Rating <span className="field__optional">(optional)</span>
            </legend>
            <div className="rating-picker">
              <div className="rating-picker__stars">
                {[1, 2, 3, 4, 5].map((value) => {
                  const selected = rating === value;
                  const filled = rating !== null && value <= rating;
                  return (
                    <label
                      key={value}
                      className={`rating-picker__star${filled ? " is-filled" : ""}${
                        selected ? " is-selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="rating"
                        value={value}
                        checked={selected}
                        onChange={() => setRating(value)}
                        aria-label={`${value} out of 5 stars`}
                        className="sr-only"
                      />
                      <StarIcon filled={filled} className="rating-picker__icon" />
                    </label>
                  );
                })}
              </div>
              {rating !== null ? (
                <div className="rating-picker__meta">
                  <span className="rating-picker__value">{rating} of 5</span>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setRating(null)}
                  >
                    Clear rating
                  </button>
                </div>
              ) : (
                <span className="rating-picker__meta">No rating</span>
              )}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor={noteId} className="field__label">
              Why it mattered <span className="field__optional">(optional)</span>
            </label>
            <textarea
              id={noteId}
              name="note"
              rows={3}
              className="field__control field__textarea"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Where you were, who you shared it with, or why it stayed with you."
            />
          </div>

          {error && (
            <div id={errorId} className="form-error" role="alert">
              {error}
            </div>
          )}

          <div className="modal__actions">
            <button
              type="button"
              className="btn btn--ghost"
              disabled={submitting}
              onClick={requestClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting
                ? "Saving..."
                : mode === "edit"
                  ? "Save changes"
                  : "Save memory"}
            </button>
          </div>
        </form>
      </div>

      {confirmingDiscard && (
        <div
          className="discard-layer"
          onMouseDown={(event) => {
            // Clicking around the question leaves it open and keeps its focus.
            if (event.target === event.currentTarget) event.preventDefault();
          }}
        >
          <div
            ref={discardRef}
            className="discard-box"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={discardId}
          >
            <h3 id={discardId} className="discard-box__title">
              Discard what you typed?
            </h3>
            <div className="discard-box__actions">
              <button
                ref={keepEditingRef}
                type="button"
                className="btn btn--ghost"
                onClick={keepEditing}
              >
                Keep editing
              </button>
              <button type="button" className="btn btn--danger" onClick={onClose}>
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
