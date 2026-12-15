import { tokenManager } from '@jujistu/shared/services/api';
import { useCallback } from 'react';

import { refreshSessionApi } from '../services/auth-service';
import type { ITokenResponse } from '../types/auth.types';

export interface IUseAuthTransportBridgeResult {
  getAccessToken: () => Promise<string | null | undefined>;
  refreshSession: (refreshToken: string) => Promise<ITokenResponse>;
}

/**
 * Hook cầu nối cấp callback ổn định (lấy access token, refresh phiên) cho tầng HTTP transport dùng chung.
 * Callback tạo trong lúc render component để tuân thủ Rules of Hooks.
 */
export function useAuthTransportBridge(): IUseAuthTransportBridgeResult {
  const getAccessToken = useCallback(async () => {
    return tokenManager.getAccessToken();
  }, []);

  const refreshSessionCallback = useCallback(async (refreshToken: string) => {
    return refreshSessionApi(refreshToken);
  }, []);

  return {
    getAccessToken,
    refreshSession: refreshSessionCallback,
  };
}
