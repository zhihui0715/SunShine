import type { Memory, MemoryTotals, MemoryType } from "@/lib/memory";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const TYPE_META: Record<
  MemoryType,
  { singular: string; plural: string; filterLabel: string }
> = {
  movie: { singular: "Movie", plural: "movies", filterLabel: "Movies" },
  song: { singular: "Song", plural: "songs", filterLabel: "Songs" },
  game: { singular: "Game", plural: "games", filterLabel: "Games" },
};

/**
 * Formats a memory date naturally without inventing a missing month or day.
 * Year only -> "2019"
 * Month + year -> "October 2024"
 * Full date -> "October 14, 2024"
 */
export function formatMemoryDate(memory: Pick<Memory, "year" | "month" | "day">): string {
  if (memory.month === null) {
    return String(memory.year);
  }
  const monthName = MONTH_NAMES[memory.month - 1];
  if (!monthName) {
    return String(memory.year);
  }
  if (memory.day === null) {
    return `${monthName} ${memory.year}`;
  }
  return `${monthName} ${memory.day}, ${memory.year}`;
}

export function formatCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatTotalsStrip(totals: MemoryTotals): string {
  return [
    formatCount(totals.movie, "movie", "movies"),
    formatCount(totals.song, "song", "songs"),
    formatCount(totals.game, "game", "games"),
  ].join(" · ");
}

export interface YearGroup {
  year: number;
  memories: Memory[];
}

/** Groups an already-sorted (newest-first) memory list by year. */
export function groupMemoriesByYear(memories: Memory[]): YearGroup[] {
  const groups: YearGroup[] = [];
  for (const memory of memories) {
    const last = groups[groups.length - 1];
    if (last && last.year === memory.year) {
      last.memories.push(memory);
    } else {
      groups.push({ year: memory.year, memories: [memory] });
    }
  }
  return groups;
}

/** Turns short API error fragments into plain sentences without changing meaning. */
export function formatApiError(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "Something went wrong. Please try again.";
  }
  const capitalized = trimmed[0].toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

/** Converts a trimmed numeric string to a number, or preserves invalid text so the API reports it. */
export function parseNumericField(raw: string): number | string | null {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return null;
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : trimmed;
  }
  return trimmed;
}
