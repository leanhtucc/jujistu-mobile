import { tokenManager } from '@jujistu/shared/services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { deleteAccount as deleteAccountService } from '../services/auth-service';
import { clearAuthCache } from './auth-query-keys';

export interface IUseDeleteAccountResult {
  deleteAccount: () => Promise<{ success: boolean; message: string }>;
  isSubmitting: boolean;
  isSuccess: boolean;
}

/**
 * Hook public gửi yêu cầu xoá tài khoản; sau khi yêu cầu kết thúc thì xoá token và cache auth.
 * Bắt buộc theo luật bảo vệ dữ liệu cá nhân (Luật 91/2025/QH15, Điều 14;
 * Nghị định 356/2025/NĐ-CP, Điều 5; vn-law-check Checklist 09 mục C).
 */
export function useDeleteAccount(): IUseDeleteAccountResult {
  const queryClient = useQueryClient();

  // Mutation gọi service; dù thành công hay lỗi đều dọn phiên cục bộ ở onSettled
  const mutation = useMutation<
    { success: boolean; message: string },
    Error,
    void
  >({
    mutationFn: async () => {
      return await deleteAccountService();
    },
    onSettled: async () => {
      await tokenManager.clearTokens();
      clearAuthCache(queryClient);
    },
  });

  // Bọc mutateAsync trong useCallback để màn hình nhận hàm ổn định
  const deleteAccount = useCallback(async () => {
    return await mutation.mutateAsync();
  }, [mutation]);

  return {
    deleteAccount,
    isSubmitting: mutation.isPending,
    isSuccess: mutation.isSuccess,
  };
}
