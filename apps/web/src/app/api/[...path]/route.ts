/**
 * Same-origin proxy to the Serio API.
 *
 * A plain `rewrites()` entry cannot carry SSE — EventSource fails to connect through it — so the
 * forward happens here instead, passing the upstream body back as a stream. That keeps CORS out of
 * the picture (dev and production alike, no origin allow-list to maintain) while `GET
 * /v1/escrows/:id/events` still streams.
 */

const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:8787";

/** Streaming must not be buffered or collapsed into a static response. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function forward(request: Request, path: string[]): Promise<Response> {
  const url = new URL(request.url);
  const target = `${API_ORIGIN}/${path.join("/")}${url.search}`;

  const headers = new Headers();
  for (const name of ["authorization", "content-type", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.text(),
      // Node's fetch buffers by default on redirect handling; keep it simple and direct.
      redirect: "manual",
    });
  } catch {
    return Response.json({ error: "The Serio API is not reachable." }, { status: 502 });
  }

  const responseHeaders = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);

  if (contentType?.includes("text/event-stream")) {
    responseHeaders.set("cache-control", "no-cache, no-transform");
    responseHeaders.set("connection", "keep-alive");
    responseHeaders.set("x-accel-buffering", "no");
  }

  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  return forward(request, (await context.params).path);
}

export async function POST(request: Request, context: Context) {
  return forward(request, (await context.params).path);
}

export async function PATCH(request: Request, context: Context) {
  return forward(request, (await context.params).path);
}

export async function DELETE(request: Request, context: Context) {
  return forward(request, (await context.params).path);
}
