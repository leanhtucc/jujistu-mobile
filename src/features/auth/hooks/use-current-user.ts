import { AuthenticationError } from '@jujistu/shared/errors/AppError';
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
  // AuthenticationError (401) tới đây nghĩa là tầng HTTP đã xử lý 401 (refresh token) nhưng không khôi phục được
  // phiên: retry vô ích nên dừng ngay để màn loading không chờ thêm; lỗi khác retry tối đa 2 lần
  const query = useQuery<IUserProfile, Error>({
    queryKey: authQueryKeys.currentUser(),
    queryFn: ({ signal }) => getCurrentUserApi({ signal }),
    enabled: options?.enabled,
    retry: (failures, error) =>
      !(error instanceof AuthenticationError) && failures < 2,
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
