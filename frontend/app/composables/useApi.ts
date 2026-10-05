// Same-origin API client. Requests go to /api/v1/... and the Nuxt proxy
// forwards them to the backend (see routeRules in nuxt.config.ts).
// useRequestFetch forwards the browser's cookies during SSR, so the session
// also works on the first, server-rendered load.
export function useApi() {
  const request = useRequestFetch();

  return <T>(path: string, options: Parameters<typeof $fetch>[1] = {}) =>
    request<T>(`/api/v1${path}`, options) as Promise<T>;
}
