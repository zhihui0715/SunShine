import { apiRoute, readJsonObject } from "@/lib/api";
import { HttpError } from "@/lib/errors";
import { deleteMemory, getMemory, updateMemory } from "@/lib/memories";
import { parseMemory } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };

function notFound(): never {
  throw new HttpError(404, "memory not found");
}

async function readId({ params }: Context): Promise<number> {
  const { id } = await params;
  const value = Number(id);
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(value) ? value : notFound();
}

/** Changes only the fields that are sent; null clears an optional field. */
export const PATCH = apiRoute(async (request, context: Context) => {
  const id = await readId(context);
  const changes = await readJsonObject(request);
  const current = getMemory(id) ?? notFound();
  const input = parseMemory({ ...current, ...changes });
  return Response.json(updateMemory(id, input) ?? notFound());
});

export const DELETE = apiRoute(async (_request, context: Context) => {
  if (!deleteMemory(await readId(context))) notFound();
  return new Response(null, { status: 204 });
});
