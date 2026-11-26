import path from "path"
import type { IncomingMessage, ServerResponse } from "http"
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { handleProviderLogo } from "./api/provider-logos/[slug].ts"

// Serves the provider logo Vercel Function locally, for `vite` and `vite preview`.
function providerLogoFunction(): Plugin {
  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url?.startsWith("/api/provider-logos/")) return next();

    const response = await handleProviderLogo(
      new Request(new URL(req.url, "http://localhost")),
      { allowLocalHosts: true }
    );
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(Buffer.from(await response.arrayBuffer()));
  };

  return {
    name: "provider-logo-function",
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), providerLogoFunction()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
