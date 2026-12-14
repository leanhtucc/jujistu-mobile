import { tokenManager } from '@jujistu/shared/services/api';
import { useCallback } from 'react';

import { refreshSession } from '../services/auth-service';
import type { TokenResponse } from '../types/auth.types';

export interface UseAuthTransportBridgeResult {
  getAccessToken: () => Promise<string | null | undefined>;
  refreshSession: (refreshToken: string) => Promise<TokenResponse>;
}

/**
 * Hook cầu nối cấp callback ổn định (lấy access token, refresh phiên) cho tầng HTTP transport dùng chung.
 * Callback tạo trong lúc render component để tuân thủ Rules of Hooks.
 */
export function useAuthTransportBridge(): UseAuthTransportBridgeResult {
  const getAccessToken = useCallback(async () => {
    return tokenManager.getAccessToken();
  }, []);

  const refreshSessionCallback = useCallback(async (refreshToken: string) => {
    return refreshSession(refreshToken);
  }, []);

  return {
    getAccessToken,
    refreshSession: refreshSessionCallback,
  };
}
