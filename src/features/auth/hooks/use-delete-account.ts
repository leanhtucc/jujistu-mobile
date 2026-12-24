import { tokenManager } from '@jujistu/shared/services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { deleteAccountApi } from '../services/auth-service';
import { toAuthError } from './auth-error-message';
import { clearAuthCache } from './auth-query-keys';

export interface IUseDeleteAccountResult {
  deleteAccount: () => Promise<void>;
  isSubmitting: boolean;
  error: Error | null;
}

/**
 * Hook tự xoá tài khoản (Luật 91/2025/QH15 Điều 14, NĐ 356/2025/NĐ-CP Điều 5).
 * Còn đơn chờ thanh toán thì không xoá. Chỉ xoá token và cache khi server đã xoá xong,
 * để lúc lỗi mạng người dùng không bị đăng xuất mà tưởng đã xoá.
 */
export function useDeleteAccount(
  hasPendingOrder: () => Promise<boolean>,
): IUseDeleteAccountResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      try {
        // Kiểm tra đơn trước, còn đơn chờ thì dừng, không gọi API xoá
        if (await hasPendingOrder()) {
          throw new Error('PENDING_ORDER');
        }
        await deleteAccountApi();
      } catch (error) {
        throw toAuthError(error, 'deleteAccount');
      }
    },
    // Server đã xoá: dọn phiên trên máy, app tự về trạng thái khách
    onSuccess: async () => {
      await tokenManager.clearTokens();
      clearAuthCache(queryClient);
    },
  });

  // Bọc mutateAsync trong useCallback để màn hình nhận hàm ổn định
  const deleteAccount = useCallback(async () => {
    await mutation.mutateAsync();
  }, [mutation]);

  return {
    deleteAccount,
    isSubmitting: mutation.isPending,
    error: mutation.error,
  };
}
