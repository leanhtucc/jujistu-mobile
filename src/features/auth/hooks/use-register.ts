/**
 * Registration flow, hook layer.
 * Flow: register screen -> useRegister -> auth-service.register -> signIn.
 * The backend creates the account without tokens, so a successful register is followed by a
 * login with the same credentials.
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

/** Feature hook for user registration; signs the new user in on success. */
export function useRegister(): UseRegisterResult {
  const queryClient = useQueryClient();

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
        throw new Error('Tài khoản đã được tạo. Vui lòng đăng nhập');
      }
    },
  });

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
