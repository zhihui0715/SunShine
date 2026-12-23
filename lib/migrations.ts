import type Database from "better-sqlite3";

interface Migration {
  id: number;
  name: string;
  sql: string;
}

// Add new steps at the end. Never edit or reorder a step that has been released.
export const migrations: readonly Migration[] = [
  {
    id: 1,
    name: "create memories",
    sql: `
      CREATE TABLE memories (
        id     INTEGER PRIMARY KEY AUTOINCREMENT,
        title  TEXT    NOT NULL CHECK (trim(title) <> ''),
        type   TEXT    NOT NULL CHECK (type IN ('movie', 'song', 'game')),
        year   INTEGER NOT NULL CHECK (year >= 1900),
        month  INTEGER CHECK (month BETWEEN 1 AND 12),
        day    INTEGER CHECK (day BETWEEN 1 AND 31),
        rating INTEGER CHECK (rating BETWEEN 1 AND 5),
        note   TEXT,
        CHECK (day IS NULL OR month IS NOT NULL)
      ) STRICT;
    `,
  },
];

/** Applies each missing step once and records it in schema_migrations. */
export function migrate(db: Database.Database): void {
  db.transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id         INTEGER PRIMARY KEY,
        name       TEXT NOT NULL,
        applied_at TEXT NOT NULL
      ) STRICT;
    `);
    const applied = new Set(db.prepare("SELECT id FROM schema_migrations").pluck().all());
    const record = db.prepare("INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)");
    for (const step of migrations) {
      if (applied.has(step.id)) continue;
      db.exec(step.sql);
      record.run(step.id, step.name, new Date().toISOString());
    }
  }).immediate();
}
