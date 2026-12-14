/**
 * Luồng đăng nhập, tầng hook.
 * LoginScreen -> useLogin (file này) -> signIn -> auth-service -> apiRequest.
 * Không gọi HTTP (thuộc service) và không hiển thị lỗi (thuộc màn hình).
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { AuthSession, LoginCredentials } from '../types/auth.types';
import { toAuthError } from './auth-error-message';
import { signIn } from './sign-in';

export interface UseLoginResult {
  login: (credentials: LoginCredentials) => Promise<AuthSession>;
  isSubmitting: boolean;
  error: Error | null;
  clearError: () => void;
}

/** Hook đăng nhập email + mật khẩu; thành công thì seed cache currentUser và app rời auth stack. */
export function useLogin(): UseLoginResult {
  const queryClient = useQueryClient();

  // Mutation gọi signIn; lỗi được đổi thành câu báo lỗi cho người dùng
  const mutation = useMutation<AuthSession, Error, LoginCredentials>({
    mutationFn: async credentials => {
      try {
        return await signIn(credentials, queryClient);
      } catch (error) {
        throw toAuthError(error);
      }
    },
  });

  // Bọc mutateAsync và reset trong useCallback để màn hình nhận hàm ổn định
  const login = useCallback(
    (credentials: LoginCredentials) => mutation.mutateAsync(credentials),
    [mutation],
  );

  const clearError = useCallback(() => {
    mutation.reset();
  }, [mutation]);

  return {
    login,
    isSubmitting: mutation.isPending,
    error: mutation.error ?? null,
    clearError,
  };
}
