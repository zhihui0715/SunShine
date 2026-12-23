import { afterEach, describe, expect, it, vi } from "vitest";
import { closeDb, getDb } from "@/lib/db";
import { migrations } from "@/lib/migrations";
import { add, api, list } from "./helpers";

const titles = async (query = "") => (await list(query)).memories.map((memory) => memory.title);

async function expectError(response: Response, status: number, message?: RegExp) {
  expect(response.status).toBe(status);
  const body = await response.json();
  expect(body).toEqual({ error: expect.any(String) });
  if (message) expect(body.error).toMatch(message);
}

describe("add, edit and delete", () => {
  it("adds a full memory", async () => {
    const full = { title: "  Hades ", type: "game", year: 2020, month: 9, day: 17, rating: 5, note: "Great" };
    const response = await api.post(full);
    expect(response.status).toBe(201);
    const saved = await response.json();
    expect(saved).toEqual({ ...full, id: expect.any(Number), title: "Hades" });
    expect((await list()).memories).toEqual([saved]);
  });

  it("adds a year-only memory with empty optional fields", async () => {
    expect(await add()).toEqual({
      id: expect.any(Number), title: "Spirited Away", type: "movie", year: 2001,
      month: null, day: null, rating: null, note: null,
    });
  });

  it("edits only the fields sent, and null clears a field", async () => {
    const memory = await add({ month: 7, day: 20, rating: 4, note: "Old" });
    const response = await api.patch(memory.id, { title: "Chihiro", day: null, note: null });
    expect(response.status).toBe(200);
    const expected = { ...memory, title: "Chihiro", day: null, note: null };
    expect(await response.json()).toEqual(expected);
    expect((await list()).memories).toEqual([expected]);
  });

  it("cannot change the id", async () => {
    const memory = await add();
    expect(await (await api.patch(memory.id, { id: 999 })).json()).toEqual(memory);
  });

  it("checks the edited memory as a whole and saves nothing on failure", async () => {
    const memory = await add({ month: 1, day: 31 });
    await expectError(await api.patch(memory.id, { month: 2 }), 400, /does not exist/);
    await expectError(await api.patch(memory.id, { month: null }), 400, /needs a month/);
    await expectError(await api.patch(memory.id, { title: " " }), 400, /title/);
    expect((await list()).memories).toEqual([memory]);
  });

  it("deletes only the chosen memory", async () => {
    const gone = await add();
    const kept = await add({ title: "Kept" });
    expect((await api.delete(gone.id)).status).toBe(204);
    expect((await list()).memories).toEqual([kept]);
    await expectError(await api.delete(gone.id), 404);
  });

  it.each(["999", "0", "abc", "1.5", "1e0", "99999999999999999999"])("returns 404 for id %s", async (id) => {
    await add();
    await expectError(await api.patch(id, { title: "x" }), 404);
    await expectError(await api.delete(id), 404);
    expect((await list()).totals.all).toBe(1);
  });
});

describe("validation", () => {
  afterEach(() => vi.useRealTimers());

  it.each([
    ["missing title", { title: undefined }, /title/],
    ["blank title", { title: " \t " }, /title/],
    ["non-text title", { title: 5 }, /title/],
    ["missing type", { type: undefined }, /type/],
    ["unknown type", { type: "book" }, /type/],
    ["missing year", { year: undefined }, /year/],
    ["year as text", { year: "2001" }, /year/],
    ["fractional year", { year: 2001.5 }, /year/],
    ["year before 1900", { year: 1899 }, /year/],
    ["month 0", { month: 0 }, /month/],
    ["month 13", { month: 13 }, /month/],
    ["day without a month", { day: 5 }, /needs a month/],
    ["day 0", { month: 1, day: 0 }, /day/],
    ["day 32", { month: 1, day: 32 }, /day/],
    ["April 31", { month: 4, day: 31 }, /does not exist/],
    ["February 29 in a normal year", { year: 2023, month: 2, day: 29 }, /does not exist/],
    ["February 29, 1900", { year: 1900, month: 2, day: 29 }, /does not exist/],
    ["rating 0", { rating: 0 }, /rating/],
    ["rating 6", { rating: 6 }, /rating/],
    ["rating 3.5", { rating: 3.5 }, /rating/],
    ["non-text note", { note: 1 }, /note/],
  ])("rejects %s", async (_name, fields, message) => {
    await expectError(await api.post({ title: "T", type: "movie", year: 2001, ...fields }), 400, message);
    expect((await list()).totals.all).toBe(0);
  });

  it("accepts February 29 in a leap year and the year 1900", async () => {
    await add({ year: 2024, month: 2, day: 29 });
    await add({ year: 1900 });
  });

  it("rejects future dates and accepts today", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 5, 15, 12) });
    const base = { title: "T", type: "song" };
    await expectError(await api.post({ ...base, year: 2027 }), 400, /year/);
    await expectError(await api.post({ ...base, year: 2026, month: 7 }), 400, /future/);
    await expectError(await api.post({ ...base, year: 2026, month: 6, day: 16 }), 400, /future/);
    for (const date of [{}, { month: 6 }, { month: 6, day: 15 }, { month: 5, day: 31 }]) {
      expect((await api.post({ ...base, year: 2026, ...date })).status).toBe(201);
    }
  });

  it.each(["{", "[]", "null", '"text"'])("rejects the body %s", async (body) => {
    await expectError(await api.post(body), 400, /body/);
  });
});

describe("search, filter, totals and order", () => {
  it("searches title and note, ignoring case", async () => {
    await add({ title: "Amélie" });
    await add({ title: "Hello", type: "song", note: "Heard in PARIS" });
    await add({ title: "千と千尋" });
    expect(await titles("?q=AMÉLIE")).toEqual(["Amélie"]);
    expect(await titles("?q=paris")).toEqual(["Hello"]);
    expect(await titles("?q=千尋")).toEqual(["千と千尋"]);
    expect(await titles("?q=missing")).toEqual([]);
    expect(await titles("?q=%20")).toHaveLength(3);
  });

  it("treats wildcard and quote characters as plain text", async () => {
    await add({ title: "100% Orange" });
    await add({ title: "It's_here" });
    expect(await titles("?q=%25")).toEqual(["100% Orange"]);
    expect(await titles("?q=_")).toEqual(["It's_here"]);
    expect(await titles("?q='")).toEqual(["It's_here"]);
  });

  it("filters by type, alone and with search, while totals count everything", async () => {
    await add({ title: "Star Wars" });
    await add({ title: "Starman", type: "song" });
    await add({ title: "Starcraft", type: "game" });
    await add({ title: "Tetris", type: "game" });
    const totals = { all: 4, movie: 1, song: 1, game: 2 };
    expect((await list()).totals).toEqual(totals);
    expect((await list("?type=game")).totals).toEqual(totals);
    expect((await list("?q=nothing")).totals).toEqual(totals);
    expect((await titles("?type=game")).sort()).toEqual(["Starcraft", "Tetris"]);
    expect(await titles("?type=game&q=star")).toEqual(["Starcraft"]);
    expect(await titles("?type=")).toHaveLength(4);
    await expectError(await api.get("?type=book"), 400, /type/);
  });

  it("returns empty totals when there is nothing saved", async () => {
    expect(await list()).toEqual({ memories: [], totals: { all: 0, movie: 0, song: 0, game: 0 } });
  });

  it("sorts newest first, with missing months and days last", async () => {
    await add({ title: "2001 only", year: 2001 });
    await add({ title: "2020 only", year: 2020 });
    await add({ title: "2020-03", year: 2020, month: 3 });
    await add({ title: "2020-03-05", year: 2020, month: 3, day: 5 });
    await add({ title: "2020-11-01", year: 2020, month: 11, day: 1 });
    await add({ title: "2001-01", year: 2001, month: 1 });
    expect(await titles()).toEqual(["2020-11-01", "2020-03-05", "2020-03", "2020 only", "2001-01", "2001 only"]);
  });
});

describe("requests from other websites", () => {
  it.each<[string, Record<string, string>]>([
    ["another origin", { origin: "https://evil.example" }],
    ["another local port", { origin: "http://127.0.0.1:4000" }],
    ["a null origin", { origin: "null" }],
    ["a rebound host", { host: "evil.example", origin: "http://evil.example" }],
    ["a lookalike host", { host: "127.0.0.1.evil.example" }],
    ["a cross-site fetch without an origin", { "sec-fetch-site": "cross-site" }],
    ["a same-site fetch from another port", { "sec-fetch-site": "same-site" }],
  ])("refuses %s on every method", async (_name, headers) => {
    const memory = await add();
    await expectError(await api.get("", headers), 403);
    await expectError(await api.post({ title: "T", type: "movie", year: 2001 }, headers), 403);
    await expectError(await api.patch(memory.id, { title: "Hacked" }, headers), 403);
    await expectError(await api.delete(memory.id, headers), 403);
    expect((await list()).memories).toEqual([memory]);
  });

  it("allows the app itself", async () => {
    const own = { origin: "http://127.0.0.1:3000", "sec-fetch-site": "same-origin" };
    expect((await api.get("", own)).status).toBe(200);
    const local = { host: "localhost:3000", origin: "http://localhost:3000" };
    expect((await api.get("", local)).status).toBe(200);
  });
});

describe("database", () => {
  it("keeps data after closing and reopening, and runs each migration once", async () => {
    const memory = await add({ month: 7, day: 20, rating: 5, note: "Still here" });
    const steps = () => getDb().prepare("SELECT * FROM schema_migrations").all();
    const before = steps();
    expect(before).toHaveLength(migrations.length);
    closeDb();
    expect((await list()).memories).toEqual([memory]);
    expect(steps()).toEqual(before);
  });

  it("reports unexpected failures without leaking details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    getDb().exec("DROP TABLE memories");
    await expectError(await api.get(), 500, /^something went wrong$/);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
