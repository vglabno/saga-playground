import { Provider, SearchParams, TVGuide } from "../types/api";

export async function fetchMovies(params: SearchParams, baseUrl: string): Promise<TVGuide> {
  const searchParams = new URLSearchParams();

  // Process date parameters

  // Add other parameters
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.append(key, value.toString());
    }
  });

  const response = await fetch(
    `${baseUrl}/titles?${searchParams.toString()}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch movies");
  }

  return response.json();
}

export async function fetchProviders(baseUrl: string): Promise<Provider[]> {
  const response = await fetch(`${baseUrl}/providers`);

  if (!response.ok) {
    throw new Error("Failed to fetch providers");
  }

  const json = await response.json();
  // Endpoint wraps the list in { data: [...] }; accept a bare array too
  return Array.isArray(json) ? json : json.data ?? [];
}

// The logo endpoint lacks CORS headers, so requests go through our own
// function (api/provider-logos/[slug].ts), which fetches
// <host>/api/logos/providers/<slug> server-side.
const PROVIDER_LOGO_PROXY = "/api/provider-logos";
export const PRODUCTION_LOGO_HOST = "https://tvguide.vg.no";

// Frontend host for an API base URL: same URL without the trailing /backend/api.
export function logoHostFromApiUrl(baseUrl: string): string | null {
  try {
    const url = new URL(baseUrl);
    const path = url.pathname.replace(/\/+$/, "").replace(/\/backend\/api$/, "");
    return `${url.origin}${path}`;
  } catch {
    return null;
  }
}

async function fetchLogoFromHost(slug: string, host: string): Promise<string | null> {
  const params = new URLSearchParams({ host });
  const response = await fetch(`${PROVIDER_LOGO_PROXY}/${encodeURIComponent(slug)}?${params}`);
  if (!response.ok) return null;

  const json: { data?: string } = await response.json().catch(() => ({}));
  if (!json.data) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(json.data)}`;
}

// Returns the provider logo as an SVG data URI, or null if none was found.
// Tries the API's own host first, since a backend may have no matching
// frontend deployment, then falls back to production.
export async function fetchProviderLogo(slug: string, apiBaseUrl: string): Promise<string | null> {
  const host = logoHostFromApiUrl(apiBaseUrl);

  if (host && host !== PRODUCTION_LOGO_HOST) {
    const logo = await fetchLogoFromHost(slug, host).catch(() => null);
    if (logo) return logo;
  }

  return fetchLogoFromHost(slug, PRODUCTION_LOGO_HOST);
}
