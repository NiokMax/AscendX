export const DEFAULT_BACKEND_ORIGIN =
  'https://ascendx-848881120657.asia-southeast1.run.app';
export const PUBLISHED_APP_ALIAS_ORIGIN = 'https://ascendx.ai.studio';

export function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    // Static GitHub Pages hosts have no Express server; route API requests to the Cloud Run backend
    if (host === 'ascendx.mayurbg.in' || host.endsWith('.github.io')) {
      return DEFAULT_BACKEND_ORIGIN;
    }
  }
  return '';
}

export function getTrustedOAuthOrigin(): string {
  const apiBase = getApiBaseUrl();
  if (apiBase) {
    try {
      return new URL(apiBase).origin;
    } catch {
      // fall through to same-origin
    }
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

export function getTrustedOAuthOrigins(): Set<string> {
  const origins = new Set<string>([DEFAULT_BACKEND_ORIGIN, PUBLISHED_APP_ALIAS_ORIGIN]);
  const primary = getTrustedOAuthOrigin();
  if (primary) origins.add(primary);
  if (typeof window !== 'undefined' && window.location.origin) {
    origins.add(window.location.origin);
  }
  return origins;
}

export function buildApiUrl(path: string): string {
  const base = getApiBaseUrl();
  return `${base}${path}`;
}
