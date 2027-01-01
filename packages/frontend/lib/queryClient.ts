import { QueryClient } from '@tanstack/react-query';

/**
 * The app's React Query client, mounted by the root layout's `QueryClientProvider`.
 * Offline-first so queries and mutations queue and replay when connectivity returns.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'offlineFirst',
      staleTime: 60_000,
      retry: 2,
    },
    mutations: {
      networkMode: 'offlineFirst',
    },
  },
});
