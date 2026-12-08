import type { QueryClient } from '@tanstack/react-query';

import type { UserProfile } from '../types/auth.types';

/**
 * Private query keys for authentication and current user server state.
 *
 * DO NOT export from `src/features/auth/index.ts`.
 * Keys are internal implementation details of auth hooks.
 */
export const authQueryKeys = {
  all: ['auth'] as const,
  currentUser: () => [...authQueryKeys.all, 'currentUser'] as const,
};

/**
 * Signs the cache out. The current-user observer stays attached to its query, so the data is
 * set to null instead of removing the query (a removed query would leave mounted observers,
 * and so the app shell, still showing the old user).
 */
export function clearAuthCache(queryClient: QueryClient): void {
  queryClient.setQueryData<UserProfile | null>(
    authQueryKeys.currentUser(),
    null,
  );
}
