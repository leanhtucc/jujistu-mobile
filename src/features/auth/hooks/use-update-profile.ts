import { useMutation, useQueryClient } from '@tanstack/react-query';
import { IUpdateProfilePayload, IUserProfile } from '../types/auth.types';
import { updateProfileApi } from '../services/auth-service';
import { toAuthError } from './auth-error-message';
import { authQueryKeys } from './auth-query-keys';
import { useCallback } from 'react';

export interface IUseUpdateProfileResult {
  updateProfile: (payload: IUpdateProfilePayload) => Promise<IUserProfile>;
  isSubmitting: boolean;
  error: Error | null;
  clearError: () => void;
}

/** Hook sửa hồ sơ; thành công thì ghi user mới vào cache currentUser để cả app hiện tên mới. */
export function useUpdateProfile(): IUseUpdateProfileResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<IUserProfile, Error, IUpdateProfilePayload>({
    // 1 . Gọi API để cập nhật hồ sơ người dùng
    mutationFn: async (payload: IUpdateProfilePayload) => {
      try {
        return await updateProfileApi(payload);
      } catch (error) {
        throw toAuthError(error, 'updateProfile');
      }
    },

    // 2 . Khi cập nhật thành công, cập nhật cache hồ sơ người dùng
    onSuccess: user => {
      queryClient.setQueryData<IUserProfile>(authQueryKeys.currentUser(), user);
    },
  });

  // 3 . Bọc lại đáp nút "update" ra cho màn hình ngoài dùng.
  const updateProfile = useCallback(
    (payload: IUpdateProfilePayload) => {
      return mutation.mutateAsync(payload);
    },
    [mutation],
  );
  const clearError = useCallback(() => {
    mutation.reset();
  }, [mutation]);

  return {
    updateProfile,
    isSubmitting: mutation.isPending,
    error: mutation.error as Error | null,
    clearError,
  };
}
