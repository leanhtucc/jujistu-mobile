import type { QueryClient } from '@tanstack/react-query';

import type { IUserProfile } from '../types/auth.types';

/**
 * Query key riêng của auth cho server state của người dùng hiện tại.
 * KHÔNG export từ `src/features/auth/index.ts`: key chỉ là chi tiết nội bộ của các hook auth.
 */
export const authQueryKeys = {
  all: ['auth'] as const,
  currentUser: () => [...authQueryKeys.all, 'currentUser'] as const,
};

/**
 * Xoá phiên khỏi cache bằng cách set currentUser về null thay vì remove query.
 * Query bị remove sẽ để các observer đang mount (và app shell) vẫn giữ user cũ.
 */
export function clearAuthCache(queryClient: QueryClient): void {
  queryClient.setQueryData<IUserProfile | null>(
    authQueryKeys.currentUser(),
    null,
  );
}
