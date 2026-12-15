import { useQuery } from '@tanstack/react-query';

import { getCurrentUserApi } from '../services/auth-service';
import type { IUserProfile } from '../types/auth.types';
import { authQueryKeys } from './auth-query-keys';

export interface IUseCurrentUserOptions {
  enabled?: boolean;
}

export interface IUseCurrentUserResult {
  user: IUserProfile | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  isAuthenticated: boolean;
  refetch: () => Promise<void>;
}

/** Hook lấy hồ sơ người dùng đang đăng nhập; truyền `signal` để huỷ request và dùng query key riêng của auth. */
export function useCurrentUser(
  options?: IUseCurrentUserOptions,
): IUseCurrentUserResult {
  const query = useQuery<IUserProfile, Error>({
    queryKey: authQueryKeys.currentUser(),
    queryFn: ({ signal }) => getCurrentUserApi({ signal }),
    enabled: options?.enabled,
  });

  return {
    user: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    isAuthenticated: Boolean(query.data),
    refetch: async () => {
      await query.refetch();
    },
  };
}
