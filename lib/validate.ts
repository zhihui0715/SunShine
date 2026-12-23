import { HttpError } from "./errors";
import { MEMORY_TYPES, type MemoryInput, type MemoryType } from "./memory";

const MIN_YEAR = 1900;

function fail(message: string): never {
  throw new HttpError(400, message);
}

export function isMemoryType(value: unknown): value is MemoryType {
  return (MEMORY_TYPES as readonly unknown[]).includes(value);
}

function wholeNumber(value: unknown, name: string, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    fail(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

function optionalNumber(value: unknown, name: string, min: number, max: number): number | null {
  return value === undefined || value === null ? null : wholeNumber(value, name, min, max);
}

/** Checks a whole memory and returns a clean copy. Unknown fields are dropped. */
export function parseMemory(body: Record<string, unknown>, now = new Date()): MemoryInput {
  const { title, type, note } = body;
  if (typeof title !== "string" || title.trim() === "") fail("title is required");
  if (!isMemoryType(type)) fail(`type must be one of: ${MEMORY_TYPES.join(", ")}`);

  // "Today" is the local calendar day, since that is what the owner sees.
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;
  const year = wholeNumber(body.year, "year", MIN_YEAR, thisYear);
  const month = optionalNumber(body.month, "month", 1, 12);
  const day = optionalNumber(body.day, "day", 1, 31);

  if (day !== null && month === null) fail("day needs a month");
  if (month !== null) {
    // Day 0 of the next month is the last day of this one.
    if (day !== null && day > new Date(year, month, 0).getDate()) fail("that date does not exist");
    if (
      year === thisYear &&
      (month > thisMonth || (month === thisMonth && day !== null && day > now.getDate()))
    ) {
      fail("date cannot be in the future");
    }
  }

  const rating = optionalNumber(body.rating, "rating", 1, 5);
  if (note !== undefined && note !== null && typeof note !== "string") fail("note must be text");

  return { title: title.trim(), type, year, month, day, rating, note: note?.trim() || null };
}
