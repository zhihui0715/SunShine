import { foldText, getDb } from "./db";
import type { Memory, MemoryInput, MemoryTotals, MemoryType } from "./memory";

const COLUMNS = "id, title, type, year, month, day, rating, note";

/** Newest first. SQLite sorts NULL lowest, so DESC puts missing months and days last. */
export function listMemories(filter: { q?: string; type?: MemoryType } = {}): Memory[] {
  const q = foldText(filter.q?.trim() ?? "");
  return getDb()
    .prepare(
      `SELECT ${COLUMNS} FROM memories
       WHERE (@type IS NULL OR type = @type)
         AND (@q = '' OR instr(fold(title), @q) > 0 OR instr(fold(note), @q) > 0)
       ORDER BY year DESC, month DESC, day DESC, id DESC`,
    )
    .all({ q, type: filter.type ?? null }) as Memory[];
}

export function countMemories(): MemoryTotals {
  const totals: MemoryTotals = { all: 0, movie: 0, song: 0, game: 0 };
  const rows = getDb().prepare("SELECT type, count(*) AS count FROM memories GROUP BY type").all() as {
    type: MemoryType;
    count: number;
  }[];
  for (const { type, count } of rows) {
    totals[type] = count;
    totals.all += count;
  }
  return totals;
}

export function getMemory(id: number): Memory | undefined {
  return getDb().prepare(`SELECT ${COLUMNS} FROM memories WHERE id = ?`).get(id) as Memory | undefined;
}

export function createMemory(input: MemoryInput): Memory {
  return getDb()
    .prepare(
      `INSERT INTO memories (title, type, year, month, day, rating, note)
       VALUES (@title, @type, @year, @month, @day, @rating, @note)
       RETURNING ${COLUMNS}`,
    )
    .get(input) as Memory;
}

export function updateMemory(id: number, input: MemoryInput): Memory | undefined {
  return getDb()
    .prepare(
      `UPDATE memories
       SET title = @title, type = @type, year = @year, month = @month, day = @day,
           rating = @rating, note = @note
       WHERE id = @id
       RETURNING ${COLUMNS}`,
    )
    .get({ ...input, id }) as Memory | undefined;
}

export function deleteMemory(id: number): boolean {
  return getDb().prepare("DELETE FROM memories WHERE id = ?").run(id).changes > 0;
}
