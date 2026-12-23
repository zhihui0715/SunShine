import { DELETE, PATCH } from "@/app/api/memories/[id]/route";
import { GET, POST } from "@/app/api/memories/route";
import type { Memory, MemoryList } from "@/lib/memory";

const BASE = "http://127.0.0.1:3000/api/memories";

export function request(method: string, url = "", body?: unknown, headers: Record<string, string> = {}) {
  return new Request(BASE + url, {
    method,
    headers: { host: "127.0.0.1:3000", ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

const context = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

export const api = {
  get: (query = "", headers?: Record<string, string>) => GET(request("GET", query, undefined, headers)),
  post: (body: unknown, headers?: Record<string, string>) => POST(request("POST", "", body, headers)),
  patch: (id: number | string, body: unknown, headers?: Record<string, string>) =>
    PATCH(request("PATCH", `/${id}`, body, headers), context(id)),
  delete: (id: number | string, headers?: Record<string, string>) =>
    DELETE(request("DELETE", `/${id}`, undefined, headers), context(id)),
};

export async function add(fields: Partial<Memory> = {}): Promise<Memory> {
  const response = await api.post({ title: "Spirited Away", type: "movie", year: 2001, ...fields });
  if (response.status !== 201) throw new Error(await response.text());
  return response.json();
}

export async function list(query = ""): Promise<MemoryList> {
  return (await api.get(query)).json();
}
