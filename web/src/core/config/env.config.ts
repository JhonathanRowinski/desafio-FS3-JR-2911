const apiUrl = import.meta.env.VITE_API_URL?.trim();

if (!apiUrl) {
  throw new Error('VITE_API_URL is required.');
}

/** Runtime API base URL. Vite forwards same-origin requests to the configured backend in development. */
export const envConfig = {
  apiUrl: import.meta.env.DEV ? new URL('/api', window.location.origin).href : apiUrl,
};
