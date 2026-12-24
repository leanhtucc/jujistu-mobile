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
        setHasToken(Boolean(token)); // setHasToken = true nếu có token, false nếu không có token
        setTokenChecked(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Chỉ gọi /me khi có token
  const { user, isLoading } = useCurrentUser({
    enabled: hasToken, // Chỉ gọi /me khi có token, vẫn lưu cache khóa `current-user`
  });

  // Đang khởi tạo khi chưa đọc xong storage, hoặc có token và đang chờ /me lần đầu.
  const isInitializing = !tokenChecked || (hasToken && isLoading);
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
    isInitializing, // chưa đọc xong storage hoặc đang chờ /me
    isAuthenticated,
    user: user ?? null,
    authStatus,
    clearSession,
  };
}
