import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db";
import { add, api, list } from "./helpers";

describe("API edge cases", () => {
  it("saves and searches long text, emoji, and Chinese text", async () => {
    const longTitle = "T".repeat(10_000);
    const longNote = "note-".repeat(10_000);
    const saved = await add({ title: longTitle, note: longNote });
    expect(saved.title).toBe(longTitle);
    expect(saved.note).toBe(longNote);
    await add({ title: "🎬 星际穿越", type: "movie", note: "喜欢这部电影 😊" });
    expect((await list("?q=%F0%9F%8E%AC")).memories.map((m) => m.title)).toEqual(["🎬 星际穿越"]);
    expect((await list("?q=%E5%96%9C%E6%AC%A2")).memories.map((m) => m.title)).toEqual(["🎬 星际穿越"]);
  });

  it("searches accented text with mixed case", async () => {
    await add({ title: "Café Élan" });
    expect((await list("?q=cAf%C3%A9")).memories.map((m) => m.title)).toEqual(["Café Élan"]);
    expect((await list("?q=%C3%89LAN")).memories.map((m) => m.title)).toEqual(["Café Élan"]);
  });

  it("ignores unknown fields and treats an empty PATCH as no change", async () => {
    const created = await api.post({ title: "Known", type: "movie", year: 2001, extra: "ignored" });
    expect(await created.json()).toEqual({ id: expect.any(Number), title: "Known", type: "movie", year: 2001, month: null, day: null, rating: null, note: null });
    const before = (await list()).memories[0];
    expect(await (await api.patch(before.id, {})).json()).toEqual(before);
  });

  it("returns not found when deleting the same memory twice", async () => {
    const item = await add();
    expect((await api.delete(item.id)).status).toBe(204);
    expect((await api.delete(item.id)).status).toBe(404);
  });

  it("does not reuse ids after a delete", async () => {
    const first = await add();
    await api.delete(first.id);
    const next = await add({ title: "Next" });
    expect(next.id).toBeGreaterThan(first.id);
  });

  it("refuses to clear the month while a day is set, and changes nothing", async () => {
    const item = await add({ month: 5, day: 12 });
    const response = await api.patch(item.id, { month: null });
    expect(response.status).toBe(400);
    expect((await list()).memories).toEqual([item]);
  });

  it("saves several concurrent adds", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => api.post({ title: `Concurrent ${i}`, type: "game", year: 2020 })));
    expect(results.map((r) => r.status)).toEqual(Array(8).fill(201));
    expect((await list()).memories).toHaveLength(8);
    expect((await list()).totals.game).toBe(8);
  });
});

describe("configured data directory", () => {
  let customDir: string | undefined;
  let customParent: string | undefined;
  afterEach(() => {
    closeDb();
    if (customParent) rmSync(customParent, { recursive: true, force: true });
    customDir = undefined;
    customParent = undefined;
  });

  it("creates a missing SUNSHINE_DATA_DIR whose path contains spaces", async () => {
    customParent = mkdtempSync(path.join(os.tmpdir(), "sunshine path test "));
    customDir = path.join(customParent, "folder with spaces", "data");
    rmSync(customParent, { recursive: true, force: true });
    process.env.SUNSHINE_DATA_DIR = customDir;
    expect((await api.post({ title: "In configured folder", type: "movie", year: 2001 })).status).toBe(201);
    expect(getDb().name).toContain(customDir);
  });
});
