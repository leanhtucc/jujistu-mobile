/**
 * Luồng đăng ký, tầng hook.
 * RegisterScreen -> useRegister (file này) -> auth-service.register -> signIn.
 * Backend tạo tài khoản mà không trả token nên đăng ký xong phải đăng nhập lại bằng cùng credential.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { register as registerService } from '../services/auth-service';
import type { AuthSession, RegisterPayload } from '../types/auth.types';
import { toAuthError } from './auth-error-message';
import { signIn } from './sign-in';

export interface UseRegisterResult {
  register: (payload: RegisterPayload) => Promise<AuthSession>;
  isSubmitting: boolean;
  error: Error | null;
  clearError: () => void;
}

/** Hook đăng ký tài khoản; thành công thì đăng nhập luôn cho người dùng mới. */
export function useRegister(): UseRegisterResult {
  const queryClient = useQueryClient();

  // Mutation: tạo tài khoản rồi signIn; mỗi bước có câu báo lỗi riêng
  const mutation = useMutation<AuthSession, Error, RegisterPayload>({
    mutationFn: async payload => {
      try {
        await registerService(payload);
      } catch (error) {
        throw toAuthError(error, 'register');
      }
      try {
        return await signIn(
          { email: payload.email, password: payload.password },
          queryClient,
        );
      } catch {
        // Tài khoản đã tạo nhưng đăng nhập tự động lỗi: báo để người dùng tự đăng nhập
        throw new Error('Tài khoản đã được tạo. Vui lòng đăng nhập');
      }
    },
  });

  // Bọc mutateAsync và reset trong useCallback để màn hình nhận hàm ổn định
  const register = useCallback(
    (payload: RegisterPayload) => mutation.mutateAsync(payload),
    [mutation],
  );

  const clearError = useCallback(() => {
    mutation.reset();
  }, [mutation]);

  return {
    register,
    isSubmitting: mutation.isPending,
    error: mutation.error ?? null,
    clearError,
  };
}
