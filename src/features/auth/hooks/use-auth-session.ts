import { tokenManager } from '@jujistu/shared/services/api';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';

import type { TAuthStatus, IUserProfile } from '../types/auth.types';
import { clearAuthCache } from './auth-query-keys';
import { useCurrentUser } from './use-current-user';

export interface IUseAuthSessionResult {
  isInitializing: boolean;
  isAuthenticated: boolean;
  user: IUserProfile | null;
  authStatus: TAuthStatus;
  clearSession: () => Promise<void>;
}

/**
 * Hook public điều phối vòng đời phiên đăng nhập; giữ các tín hiệu sẵn sàng của ADR-0009
 * và cung cấp `clearSession` (xoá token + cache).
 */
export function useAuthSession(): IUseAuthSessionResult {
  const queryClient = useQueryClient();
  const [tokenChecked, setTokenChecked] = useState(false);
  const [hasToken, setHasToken] = useState(false);

  // Đọc token đã lưu một lần khi mount; bỏ qua kết quả nếu đã unmount
  useEffect(() => {
    let isMounted = true;

    tokenManager.getAccessToken().then(token => {
      if (isMounted) {
        setHasToken(Boolean(token));
        setTokenChecked(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Chỉ gọi /me khi có token
  const { user, isLoading, isError } = useCurrentUser({
    enabled: hasToken,
  });

  // Suy ra trạng thái: đang khởi tạo -> đã đăng nhập -> khách
  const isInitializing =
    !tokenChecked || (hasToken && isLoading && !user && !isError);
  const isAuthenticated = Boolean(user);

  const authStatus: TAuthStatus = isInitializing
    ? { status: 'initializing' }
    : isAuthenticated && user
    ? { status: 'authenticated', user }
    : { status: 'guest' };

  // Xoá token, cache user và đánh dấu không còn token
  const clearSession = useCallback(async () => {
    await tokenManager.clearTokens();
    clearAuthCache(queryClient);
    setHasToken(false);
  }, [queryClient]);

  return {
    isInitializing,
    isAuthenticated,
    user: user ?? null,
    authStatus,
    clearSession,
  };
}

/** Alias tương thích ngược cho các nơi đang dùng tên cũ. */
export const useAuthState = useAuthSession;
