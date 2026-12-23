import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";
import { closeDb } from "@/lib/db";

// Every test gets its own throwaway data folder, never the real one.
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "sunshine-test-"));
  process.env.SUNSHINE_DATA_DIR = dir;
});

afterEach(() => {
  closeDb();
  rmSync(dir, { recursive: true, force: true });
});
