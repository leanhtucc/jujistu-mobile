import { useAuthTransportBridge } from '@jujistu/features/auth';
import {
  refreshAccessToken,
  setApiAccessTokenProvider,
  setApiUnauthorizedHandler,
} from '@jujistu/shared/services/api';
import React, { type PropsWithChildren, useLayoutEffect } from 'react';

/**
 * Cầu nối trạng thái phiên đăng nhập với HTTP client dùng chung:
 * cấp access token cho mỗi request và xử lý 401 bằng refresh token rồi retry request.
 */
export function ApiAccessTokenBridge({ children }: PropsWithChildren) {
  const { getAccessToken, refreshSession } = useAuthTransportBridge();

  // Đăng ký provider token; dùng useLayoutEffect để provider có trước các useEffect gọi API của màn con
  useLayoutEffect(() => {
    setApiAccessTokenProvider(getAccessToken);

    return () => {
      setApiAccessTokenProvider(null);
    };
  }, [getAccessToken]);

  // Đăng ký handler 401: refresh token thành công thì báo client retry, lỗi thì không retry
  useLayoutEffect(() => {
    setApiUnauthorizedHandler(async () => {
      try {
        const newAccessToken = await refreshAccessToken(
          async refreshTokenValue => {
            const response = await refreshSession(refreshTokenValue);
            return {
              accessToken: response.accessToken,
              refreshToken: response.refreshToken,
            };
          },
        );

        return { retry: Boolean(newAccessToken) };
      } catch {
        return { retry: false };
      }
    });

    return () => {
      setApiUnauthorizedHandler(null);
    };
  }, [refreshSession]);

  return <>{children}</>;
}
