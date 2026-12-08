/**
 * Shared sign-in sequence for useLogin and useRegister.
 * Flow: login (tokens) -> tokenManager.saveTokens -> GET /me -> seed currentUser cache.
 * The profile call needs the stored token, so tokens are saved first; if the profile call
 * fails the tokens are cleared again so the app never holds a half-open session.
 */
import { tokenManager } from '@jujistu/shared/services/api';
import type { QueryClient } from '@tanstack/react-query';

import { getCurrentUser, login } from '../services/auth-service';
import type { AuthSession, LoginCredentials } from '../types/auth.types';
import { authQueryKeys } from './auth-query-keys';

/** Signs in with email + password and returns the full session. */
export async function signIn(
  credentials: LoginCredentials,
  queryClient: QueryClient,
): Promise<AuthSession> {
  const tokens = await login(credentials);
  await tokenManager.saveTokens(tokens);
  try {
    const user = await getCurrentUser();
    queryClient.setQueryData(authQueryKeys.currentUser(), user);
    return { user, ...tokens };
  } catch (error) {
    await tokenManager.clearTokens();
    throw error;
  }
}
