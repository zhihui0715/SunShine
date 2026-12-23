// Shared types. Safe to import from both server and browser code.

export const MEMORY_TYPES = ["movie", "song", "game"] as const;

export type MemoryType = (typeof MEMORY_TYPES)[number];

export interface Memory {
  id: number;
  title: string;
  type: MemoryType;
  year: number;
  month: number | null;
  day: number | null;
  rating: number | null;
  note: string | null;
}

/** A memory before it is saved. */
export type MemoryInput = Omit<Memory, "id">;

/** Counts of every saved memory, regardless of any search or filter. */
export type MemoryTotals = Record<"all" | MemoryType, number>;

/** Response of GET /api/memories. */
export interface MemoryList {
  memories: Memory[];
  totals: MemoryTotals;
}

/** Body of every failed API response. */
export interface ApiError {
  error: string;
}
