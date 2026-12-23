import { HttpError } from "./errors";
import type { ApiError } from "./memory";

const LOCAL_HOST = /^(127\.0\.0\.1|localhost)(:\d{1,5})?$/i;

/**
 * Refuses requests made by other websites.
 * - Host must be this computer, which stops DNS rebinding.
 * - Origin, when sent, must be this app.
 * - Sec-Fetch-Site covers cross-site GETs, which browsers send without an Origin.
 */
export function assertLocalRequest(request: Request): void {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (
    !LOCAL_HOST.test(host) ||
    (origin !== null && origin.toLowerCase() !== `http://${host.toLowerCase()}`) ||
    (site !== null && site !== "same-origin" && site !== "none")
  ) {
    throw new HttpError(403, "requests from other websites are not allowed");
  }
}

/** Wraps a route handler with the origin check and the shared error format. */
export function apiRoute<Args extends unknown[]>(
  handler: (request: Request, ...args: Args) => Response | Promise<Response>,
) {
  return async (request: Request, ...args: Args): Promise<Response> => {
    try {
      assertLocalRequest(request);
      return await handler(request, ...args);
    } catch (error) {
      if (error instanceof HttpError) {
        return Response.json({ error: error.message } satisfies ApiError, { status: error.status });
      }
      console.error(error);
      return Response.json({ error: "something went wrong" } satisfies ApiError, { status: 500 });
    }
  };
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "body must be valid JSON");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "body must be a JSON object");
  }
  return body as Record<string, unknown>;
}
