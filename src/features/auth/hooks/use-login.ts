/**
 * Login flow, hook layer.
 * Flow: login screen -> useLogin (this file) -> signIn -> auth-service -> apiRequest.
 * Responsibility: expose the mutation with user-facing error copy.
 * Not here: HTTP calls (service) and error display (screen).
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

/**
 * Feature hook for email + password authentication.
 * On success the currentUser cache is seeded, which moves the app out of the auth stack.
 */
export function useLogin(): UseLoginResult {
  const queryClient = useQueryClient();

  const mutation = useMutation<AuthSession, Error, LoginCredentials>({
    mutationFn: async credentials => {
      try {
        return await signIn(credentials, queryClient);
      } catch (error) {
        throw toAuthError(error);
      }
    },
  });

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
