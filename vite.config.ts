import path from "path"
import type { IncomingMessage, ServerResponse } from "http"
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The logo endpoint sends no CORS headers, so the browser can't fetch it
// directly. This middleware fetches it server-side instead:
//   /provider-logos/<slug>?host=<origin>  ->  <origin>/api/logos/providers/<slug>
function providerLogoProxy(): Plugin {
  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url ?? "", "http://localhost");
    const match = url.pathname.match(/^\/provider-logos\/([a-z0-9-]+)$/i);
    if (!match) return next();

    let origin: string;
    try {
      const host = new URL(url.searchParams.get("host") ?? "");
      if (host.protocol !== "http:" && host.protocol !== "https:") throw new Error();
      origin = host.origin;
    } catch {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: "Invalid host" }));
      return;
    }

    try {
      const upstream = await fetch(`${origin}/api/logos/providers/${match[1]}`, {
        signal: AbortSignal.timeout(5000),
      });
      res.statusCode = upstream.status;
      res.setHeader("Content-Type", upstream.headers.get("content-type") ?? "application/json");
      res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch {
      res.statusCode = 502;
      res.end(JSON.stringify({ error: "Upstream unreachable" }));
    }
  };

  return {
    name: "provider-logo-proxy",
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), providerLogoProxy()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
