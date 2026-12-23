"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MEMORY_TYPES,
  type ApiError,
  type Memory,
  type MemoryList,
  type MemoryTotals,
  type MemoryType,
} from "@/lib/memory";
import {
  formatApiError,
  formatCount,
  formatTotalsStrip,
  groupMemoriesByYear,
  TYPE_META,
} from "./format";
import { CloseIcon, PlusIcon, SearchIcon, SunMark } from "./Icons";
import { MemoryCard } from "./MemoryCard";
import { MemoryFormModal } from "./MemoryFormModal";

type FilterValue = "all" | MemoryType;

const FILTER_OPTIONS: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All" },
  ...MEMORY_TYPES.map((type) => ({ value: type, label: TYPE_META[type].filterLabel })),
];

const EMPTY_TOTALS: MemoryTotals = { all: 0, movie: 0, song: 0, game: 0 };

interface ModalState {
  mode: "add" | "edit";
  memory: Memory | null;
}

interface NoticeState {
  text: string;
  showReset?: boolean;
}

function doesMemoryMatch(memory: Memory, query: string, filter: FilterValue): boolean {
  if (filter !== "all" && memory.type !== filter) {
    return false;
  }
  const trimmed = query.trim().toLocaleLowerCase();
  if (!trimmed) {
    return true;
  }
  const inTitle = memory.title.toLocaleLowerCase().includes(trimmed);
  const inNote = (memory.note ?? "").toLocaleLowerCase().includes(trimmed);
  return inTitle || inNote;
}

export function Scrapbook() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [totals, setTotals] = useState<MemoryTotals>(EMPTY_TOTALS);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<FilterValue>("all");
  const [reloadToken, setReloadToken] = useState(0);

  const [modal, setModal] = useState<ModalState | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const addButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const requestIdRef = useRef(0);
  const activeAbortRef = useRef<AbortController | null>(null);

  // Debounce search typing so quick keystrokes feel calm without losing responsiveness.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === appliedQuery) return;
    const timer = window.setTimeout(() => {
      setAppliedQuery(trimmed);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchInput, appliedQuery]);

  // Fetch memories whenever the applied query, type filter, or reload token changes.
  // A sequence counter plus AbortController stops slow older answers from replacing newer ones.
  useEffect(() => {
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;
    const requestId = ++requestIdRef.current;

    const params = new URLSearchParams();
    if (appliedQuery) {
      params.set("q", appliedQuery);
    }
    if (typeFilter !== "all") {
      params.set("type", typeFilter);
    }
    const queryString = params.toString();
    const url = queryString ? `/api/memories?${queryString}` : "/api/memories";

    setIsFetching(true);

    (async () => {
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (requestId !== requestIdRef.current) return;

        if (!response.ok) {
          let message = "Could not load your memories. Please try again.";
          try {
            const data = (await response.json()) as Partial<ApiError>;
            if (typeof data.error === "string") {
              message = formatApiError(data.error);
            }
          } catch {
            // Keep fallback copy.
          }
          setLoadError(message);
          setIsFetching(false);
          return;
        }

        const data = (await response.json()) as MemoryList;
        if (requestId !== requestIdRef.current) return;

        setMemories(data.memories);
        setTotals(data.totals);
        setLoadError(null);
        setHasLoaded(true);
        setIsFetching(false);
      } catch (err) {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }
        const message =
          err instanceof Error && err.name === "AbortError"
            ? null
            : "Could not reach SunShine. Make sure the local server is running and try again.";
        if (message) {
          setLoadError(message);
          setIsFetching(false);
        }
      }
    })();

    return () => {
      controller.abort();
    };
  }, [appliedQuery, typeFilter, reloadToken]);

  const yearGroups = useMemo(() => groupMemoriesByYear(memories), [memories]);

  const isFiltered = appliedQuery !== "" || typeFilter !== "all";
  const hasSearchText = searchInput.trim() !== "";

  const restoreFocus = useCallback(() => {
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    window.requestAnimationFrame(() => {
      if (target && document.body.contains(target)) {
        target.focus();
      } else {
        addButtonRef.current?.focus();
      }
    });
  }, []);

  const openAddModal = useCallback((trigger?: HTMLElement | null) => {
    returnFocusRef.current = trigger ?? addButtonRef.current;
    setNotice(null);
    setModal({ mode: "add", memory: null });
  }, []);

  const openEditModal = useCallback((memory: Memory, trigger: HTMLButtonElement | null) => {
    returnFocusRef.current = trigger ?? addButtonRef.current;
    setNotice(null);
    setModal({ mode: "edit", memory });
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
    restoreFocus();
  }, [restoreFocus]);

  const handleSaved = useCallback(
    (saved: Memory, mode: "add" | "edit") => {
      setModal(null);
      setReloadToken((value) => value + 1);
      const hiddenByFilter = !doesMemoryMatch(saved, appliedQuery, typeFilter);
      if (mode === "add") {
        setNotice({
          text: hiddenByFilter
            ? `Added “${saved.title}”. It is hidden by the current search or filter.`
            : `Added “${saved.title}”.`,
          showReset: hiddenByFilter,
        });
      } else {
        setNotice({
          text: hiddenByFilter
            ? `Saved changes to “${saved.title}”. It no longer matches the current search or filter.`
            : `Saved changes to “${saved.title}”.`,
          showReset: hiddenByFilter,
        });
      }
      restoreFocus();
    },
    [appliedQuery, typeFilter, restoreFocus],
  );

  const handleDeleted = useCallback((deleted: Memory) => {
    setReloadToken((value) => value + 1);
    setNotice({ text: `Deleted “${deleted.title}”.` });
    window.requestAnimationFrame(() => {
      addButtonRef.current?.focus();
    });
  }, []);

  function resetFilters() {
    setSearchInput("");
    setAppliedQuery("");
    setTypeFilter("all");
  }

  function clearSearch() {
    setSearchInput("");
    setAppliedQuery("");
  }

  function renderNothingFoundMessage(): string {
    if (appliedQuery && typeFilter !== "all") {
      return `No ${TYPE_META[typeFilter].plural} match “${appliedQuery}”.`;
    }
    if (appliedQuery) {
      return `Nothing matches “${appliedQuery}”.`;
    }
    if (typeFilter !== "all") {
      return `No ${TYPE_META[typeFilter].plural} saved yet.`;
    }
    return "No memories match this view.";
  }

  const showInitialLoading = !hasLoaded && isFetching && !loadError;
  const showInitialError = !hasLoaded && loadError !== null;
  const showEmptyScrapbook = hasLoaded && !loadError && totals.all === 0 && !isFiltered;
  const showNothingFound = hasLoaded && !loadError && memories.length === 0 && !showEmptyScrapbook;
  const showTimeline = hasLoaded && memories.length > 0;

  return (
    <div className="page-shell">
      <header className="site-header">
        <div className="site-header__brand">
          <div className="brand-lockup">
            <SunMark className="brand-lockup__mark" />
            <h1 className="brand-lockup__title">SunShine</h1>
          </div>
          {hasLoaded && (
            <p className="totals-strip" aria-label="Saved memories total">
              {formatTotalsStrip(totals)}
            </p>
          )}
        </div>

        <button
          ref={addButtonRef}
          type="button"
          className="btn btn--primary"
          onClick={() => openAddModal(addButtonRef.current)}
        >
          <PlusIcon />
          <span>Add memory</span>
        </button>
      </header>

      <section className="toolbar" aria-label="Search and filter memories">
        <div className="search-box">
          <SearchIcon className="search-box__icon" />
          <label htmlFor="memory-search" className="sr-only">
            Search titles and notes
          </label>
          <input
            id="memory-search"
            type="search"
            className="search-box__input"
            placeholder="Search titles and notes..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && searchInput) {
                event.preventDefault();
                clearSearch();
              }
            }}
          />
          {hasSearchText && (
            <button
              type="button"
              className="search-box__clear"
              aria-label="Clear search"
              onClick={clearSearch}
            >
              <CloseIcon />
            </button>
          )}
        </div>

        <div className="filter-group" role="group" aria-label="Filter by type">
          {FILTER_OPTIONS.map((option) => {
            const active = typeFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={`filter-pill${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setTypeFilter(option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </section>

      {notice && (
        <div className="notice-bar" role="status" aria-live="polite">
          <span>{notice.text}</span>
          <div className="notice-bar__actions">
            {notice.showReset && (
              <button
                type="button"
                className="btn-link"
                onClick={() => {
                  resetFilters();
                  setNotice(null);
                }}
              >
                Show all memories
              </button>
            )}
            <button
              type="button"
              className="icon-button icon-button--sm"
              aria-label="Dismiss message"
              onClick={() => setNotice(null)}
            >
              <CloseIcon />
            </button>
          </div>
        </div>
      )}

      {hasLoaded && loadError && (
        <div className="inline-error" role="alert">
          <p>{loadError}</p>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setReloadToken((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}

      <main className="content" aria-busy={isFetching}>
        {showInitialLoading && (
          <div className="loading-state" role="status" aria-live="polite">
            <span className="sr-only">Loading your memories...</span>
            <div className="skeleton-year" />
            <div className="memory-grid">
              {[0, 1, 2].map((index) => (
                <div key={index} className="skeleton-card" />
              ))}
            </div>
          </div>
        )}

        {showInitialError && (
          <section className="state-panel" role="alert">
            <h2 className="state-panel__title">Couldn&apos;t load your scrapbook</h2>
            <p className="state-panel__body">{loadError}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setLoadError(null);
                setReloadToken((value) => value + 1);
              }}
            >
              Try again
            </button>
          </section>
        )}

        {showEmptyScrapbook && (
          <section className="state-panel state-panel--welcome">
            <div className="state-panel__mark">
              <SunMark />
            </div>
            <h2 className="state-panel__title">Your scrapbook starts here</h2>
            <p className="state-panel__body">
              Save the movies, songs, and games that stayed with you. Add just a title and year to
              begin, or write down why it mattered.
            </p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => openAddModal()}
            >
              <PlusIcon />
              <span>Add your first memory</span>
            </button>
          </section>
        )}

        {showNothingFound && (
          <section className="state-panel">
            <h2 className="state-panel__title">Nothing found</h2>
            <p className="state-panel__body">{renderNothingFoundMessage()}</p>
            <div className="state-panel__actions">
              {isFiltered && (
                <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                  Show all memories
                </button>
              )}
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openAddModal()}
              >
                <PlusIcon />
                <span>
                  {typeFilter === "all"
                    ? "Add memory"
                    : `Add a ${TYPE_META[typeFilter].singular.toLowerCase()}`}
                </span>
              </button>
            </div>
          </section>
        )}

        {showTimeline && (
          <div className={`timeline${isFetching ? " is-refreshing" : ""}`}>
            {yearGroups.map((group) => (
              <section
                key={group.year}
                className="year-section"
                aria-labelledby={`year-heading-${group.year}`}
              >
                <div className="year-heading-row">
                  <h2 id={`year-heading-${group.year}`} className="year-heading">
                    {group.year}
                  </h2>
                  <span className="year-rule" aria-hidden="true" />
                  <span className="year-count">
                    {formatCount(group.memories.length, "memory", "memories")}
                  </span>
                </div>

                <div className="memory-grid">
                  {group.memories.map((memory) => (
                    <MemoryCard
                      key={memory.id}
                      memory={memory}
                      onEdit={openEditModal}
                      onDeleted={handleDeleted}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {modal && (
        <MemoryFormModal
          mode={modal.mode}
          initialMemory={modal.memory}
          defaultType={typeFilter === "all" ? "movie" : typeFilter}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
