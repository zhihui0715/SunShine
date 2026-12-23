import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { migrate } from "./migrations";

/** Lower-cases every alphabet; SQLite's own lower() only handles A-Z. */
export function foldText(text: string): string {
  return text.normalize("NFC").toLowerCase();
}

/** Set SUNSHINE_DATA_DIR to keep the data somewhere other than ~/SunShineData. */
export function dataDir(): string {
  return process.env.SUNSHINE_DATA_DIR?.trim() || path.join(homedir(), "SunShineData");
}

// Kept on globalThis so dev-mode reloads reuse the open connection.
const store = globalThis as typeof globalThis & { sunshineDb?: Database.Database };

/** Opens the database on first use, so building the app never touches data. */
export function getDb(): Database.Database {
  if (store.sunshineDb) return store.sunshineDb;
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, "sunshine.db"));
  try {
    db.function("fold", { deterministic: true }, (text) => (text === null ? null : foldText(String(text))));
    migrate(db);
  } catch (error) {
    db.close();
    throw error;
  }
  store.sunshineDb = db;
  return db;
}

export function closeDb(): void {
  store.sunshineDb?.close();
  store.sunshineDb = undefined;
}
