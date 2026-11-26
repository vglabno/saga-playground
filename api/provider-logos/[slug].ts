// Proxies tvguide provider logos, since the logo endpoint sends no CORS headers:
//   /api/provider-logos/<slug>?host=<origin>  ->  <origin>/api/logos/providers/<slug>
//
// Runs as a Vercel Function in production and as Vite middleware in development
// (see vite.config.ts). Kept self-contained: Vercel does not bundle ESM functions,
// so extensionless relative imports would fail at runtime.

const UPSTREAM_PATH = "/api/logos/providers";
const TIMEOUT_MS = 5000;
const MAX_BYTES = 1024 * 1024;
const SLUG_PATTERN = /^[a-z0-9-]+$/i;

interface Options {
  // Also allow http://localhost and http://127.0.0.1 (local development only)
  allowLocalHosts?: boolean;
}

function json(body: unknown, status: number, cacheControl?: string): Response {
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
  if (cacheControl) headers.set("Cache-Control", cacheControl);
  return new Response(JSON.stringify(body), { status, headers });
}

// Only tvguide hosts may be fetched, so this can't be used as an open proxy.
function allowedOrigin(value: string | null, { allowLocalHosts }: Options): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname;
    if (url.protocol === "https:" && (host === "vg.no" || host.endsWith(".vg.no"))) {
      return url.origin;
    }
    if (allowLocalHosts && (host === "localhost" || host === "127.0.0.1")) {
      return url.origin;
    }
  } catch {
    // Invalid URL
  }
  return null;
}

export async function handleProviderLogo(request: Request, options: Options = {}): Promise<Response> {
  const url = new URL(request.url);
  const slug = decodeURIComponent(url.pathname.split("/").pop() ?? "");
  if (!SLUG_PATTERN.test(slug)) {
    return json({ error: "Invalid slug" }, 400);
  }

  const origin = allowedOrigin(url.searchParams.get("host"), options);
  if (!origin) {
    return json({ error: "Host not allowed" }, 400);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${origin}${UPSTREAM_PATH}/${slug}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return json({ error: "Upstream unreachable" }, 502);
  }

  if (upstream.status === 404) {
    return json({ error: "Not found" }, 404, "public, s-maxage=300");
  }
  if (!upstream.ok) {
    return json({ error: `Upstream returned ${upstream.status}` }, 502);
  }

  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_BYTES) {
    return json({ error: "Upstream response too large" }, 502);
  }

  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder().decode(body))?.data;
  } catch {
    return json({ error: "Invalid upstream response" }, 502);
  }
  if (typeof data !== "string" || !data.trimStart().startsWith("<svg")) {
    return json({ error: "Invalid upstream response" }, 502);
  }

  return json({ slug, data }, 200, "public, s-maxage=86400, stale-while-revalidate=604800");
}

export function GET(request: Request): Promise<Response> {
  return handleProviderLogo(request);
}
