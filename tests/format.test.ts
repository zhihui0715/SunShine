import { describe, expect, it } from "vitest";
import {
  formatApiError,
  formatCount,
  formatMemoryDate,
  formatTotalsStrip,
  groupMemoriesByYear,
  parseNumericField,
} from "@/components/format";
import type { Memory } from "@/lib/memory";

const memory = (year: number, month: number | null = null, day: number | null = null): Memory => ({
  id: 1, title: "Title", type: "movie", year, month, day, rating: null, note: null,
});

describe("memory formatting", () => {
  it("formats year only, month and year, and full dates", () => {
    expect(formatMemoryDate(memory(2019))).toBe("2019");
    expect(formatMemoryDate(memory(2024, 10))).toBe("October 2024");
    expect(formatMemoryDate(memory(2024, 10, 14))).toBe("October 14, 2024");
  });

  it("formats singular and plural counts and the totals strip", () => {
    expect(formatCount(1, "memory", "memories")).toBe("1 memory");
    expect(formatCount(0, "memory", "memories")).toBe("0 memories");
    expect(formatCount(2, "memory", "memories")).toBe("2 memories");
    expect(formatTotalsStrip({ all: 6, movie: 1, song: 2, game: 3 })).toBe("1 movie · 2 songs · 3 games");
  });

  it("groups adjacent years in the given order and accepts an empty list", () => {
    const newest = memory(2024);
    const another = { ...memory(2024), id: 2 };
    const older = memory(2020);
    expect(groupMemoriesByYear([newest, another, older])).toEqual([
      { year: 2024, memories: [newest, another] }, { year: 2020, memories: [older] },
    ]);
    expect(groupMemoriesByYear([])).toEqual([]);
  });

  it("turns API errors into sentences", () => {
    expect(formatApiError("  title is required  ")).toBe("Title is required.");
    expect(formatApiError("Already done!")).toBe("Already done!");
    expect(formatApiError("  ")).toBe("Something went wrong. Please try again.");
  });

  it.each([
    ["", null], ["   ", null], [" 12 ", 12], ["-2.5", -2.5], ["text", "text"], ["1e2", "1e2"],
  ] as const)("parses numeric field %j", (input, expected) => {
    expect(parseNumericField(input)).toBe(expected);
  });
});
