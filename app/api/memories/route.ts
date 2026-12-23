import { apiRoute, readJsonObject } from "@/lib/api";
import { HttpError } from "@/lib/errors";
import { countMemories, createMemory, listMemories } from "@/lib/memories";
import { MEMORY_TYPES, type MemoryList } from "@/lib/memory";
import { isMemoryType, parseMemory } from "@/lib/validate";

export const GET = apiRoute((request) => {
  const params = new URL(request.url).searchParams;
  const q = params.get("q") ?? undefined;
  const type = params.get("type") || undefined;
  if (type !== undefined && !isMemoryType(type)) {
    throw new HttpError(400, `type must be one of: ${MEMORY_TYPES.join(", ")}`);
  }
  return Response.json({ memories: listMemories({ q, type }), totals: countMemories() } satisfies MemoryList);
});

export const POST = apiRoute(async (request) => {
  const input = parseMemory(await readJsonObject(request));
  return Response.json(createMemory(input), { status: 201 });
});
