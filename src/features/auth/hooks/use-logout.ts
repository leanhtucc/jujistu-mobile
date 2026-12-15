import { tokenManager } from '@jujistu/shared/services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { logout as logoutService } from '../services/auth-service';
import { clearAuthCache } from './auth-query-keys';

export interface IUseLogoutResult {
  logout: () => Promise<void>;
  isSubmitting: boolean;
}

/** Hook đăng xuất; token và cache auth luôn bị xoá ở onSettled kể cả khi server thu hồi phiên thất bại. */
export function useLogout(): IUseLogoutResult {
  const queryClient = useQueryClient();

  // Mutation gọi service logout; dọn phiên cục bộ ở onSettled
  const mutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      try {
        await logoutService();
      } catch {
        // Server thu hồi lỗi cũng không sao: credential cục bộ vẫn phải bị xoá ở onSettled
      }
    },
    onSettled: async () => {
      await tokenManager.clearTokens();
      clearAuthCache(queryClient);
    },
  });

  // Bọc mutateAsync trong useCallback để màn hình nhận hàm ổn định
  const logout = useCallback(async () => {
    await mutation.mutateAsync();
  }, [mutation]);

  return {
    logout,
    isSubmitting: mutation.isPending,
  };
}
