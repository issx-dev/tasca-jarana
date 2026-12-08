/**
 * Entry point. `PUBLIC_API_URL` unset → static data (beta). Set → jarana-api.
 * Build time (Astro frontmatter) and browser share the same contract.
 * If the API is down at build time we fall back to the committed data so a
 * deploy never breaks the site.
 */
import type { JaranaApi } from './client';
import { staticApi } from './adapters/static';
import { createHttpApi } from './adapters/http';

let instance: JaranaApi | null = null;

export const api = (): JaranaApi => {
  if (instance) return instance;
  const baseUrl = import.meta.env.PUBLIC_API_URL as string | undefined;
  if (!baseUrl) return (instance = staticApi);
  const http = createHttpApi({ baseUrl });
  // Read methods degrade to static data; writes surface their errors.
  instance = {
    ...http,
    features: () => http.features().catch(() => staticApi.features()),
    venue: () => http.venue().catch(() => staticApi.venue()),
    hours: () => http.hours().catch(() => staticApi.hours()),
    menu: () => http.menu().catch(() => staticApi.menu()),
  };
  return instance;
};

export type { JaranaApi } from './client';
export * from './contracts';
export { ApiError } from './errors';
export { composeReservationMessage } from './adapters/static';
