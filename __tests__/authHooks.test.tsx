import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { authQueryKeys } from '../src/features/auth/hooks/auth-query-keys';
import { useAuthSession } from '../src/features/auth/hooks/use-auth-session';
import {
  type IUseCurrentUserResult,
  useCurrentUser,
} from '../src/features/auth/hooks/use-current-user';
import { useLogout } from '../src/features/auth/hooks/use-logout';
import { useLogin } from '../src/features/auth/hooks/use-login';
import * as authService from '../src/features/auth/services/auth-service';
import { useWallet } from '../src/features/missions/hooks/use-wallet';
import { getWalletApi } from '../src/features/missions/services/mission-service';
import { tokenManager } from '@jujistu/shared/services/api';
import { createQueryClient } from '@jujistu/shared/services/api/query-client';
import {
  AuthenticationError,
  NetworkError,
} from '@jujistu/shared/errors/AppError';

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

jest.mock('../src/features/auth/services/auth-service', () => ({
  loginApi: jest.fn(),
  getCurrentUserApi: jest.fn(),
  logoutApi: jest.fn(),
}));

jest.mock('../src/features/missions/services/mission-service', () => ({
  getWalletApi: jest.fn(),
}));

jest.mock('@jujistu/shared/services/api', () => {
  const actual = jest.requireActual('@jujistu/shared/services/api');
  return {
    ...actual,
    tokenManager: {
      getAccessToken: jest.fn().mockResolvedValue(null),
      saveTokens: jest.fn().mockResolvedValue(undefined),
      clearTokens: jest.fn().mockResolvedValue(undefined),
    },
  };
});

function createTestWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { queryClient, Wrapper };
}

describe('Auth Feature Hooks', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('useLogin', () => {
    const credentials = {
      email: 'athlete@jujistu.app',
      password: 'secret-pass',
    };
    const user = {
      id: 'us_1',
      email: credentials.email,
      displayName: 'Athlete',
    };

    function renderLogin() {
      const { queryClient, Wrapper } = createTestWrapper();
      const result = {} as { current: ReturnType<typeof useLogin> };
      function TestComponent() {
        result.current = useLogin();
        return null;
      }
      act(() => {
        ReactTestRenderer.create(
          <Wrapper>
            <TestComponent />
          </Wrapper>,
        );
      });
      return { queryClient, result };
    }

    it('saves tokens, then loads the profile and seeds the currentUser cache', async () => {
      (authService.loginApi as jest.Mock).mockResolvedValueOnce({
        accessToken: 'access-123',
        refreshToken: 'refresh-456',
      });
      (authService.getCurrentUserApi as jest.Mock).mockResolvedValueOnce(user);
      const { queryClient, result } = renderLogin();

      await act(async () => {
        await result.current.login(credentials);
      });

      expect(tokenManager.saveTokens).toHaveBeenCalledWith({
        accessToken: 'access-123',
        refreshToken: 'refresh-456',
      });
      const saveOrder = (tokenManager.saveTokens as jest.Mock).mock
        .invocationCallOrder[0];
      const meOrder = (authService.getCurrentUserApi as jest.Mock).mock
        .invocationCallOrder[0];
      expect(saveOrder).toBeLessThan(meOrder);
      expect(queryClient.getQueryData(authQueryKeys.currentUser())).toEqual(
        user,
      );
    });

    it('clears the tokens again when the profile call fails', async () => {
      (authService.loginApi as jest.Mock).mockResolvedValueOnce({
        accessToken: 'a',
        refreshToken: 'r',
      });
      (authService.getCurrentUserApi as jest.Mock).mockRejectedValueOnce(
        new Error('NOT_FOUND'),
      );
      const { queryClient, result } = renderLogin();

      await act(async () => {
        await result.current.login(credentials).catch(() => undefined);
      });

      expect(tokenManager.clearTokens).toHaveBeenCalled();
      expect(
        queryClient.getQueryData(authQueryKeys.currentUser()),
      ).toBeUndefined();
      expect(result.current.error?.message).toBe(
        'Không thể đăng nhập. Vui lòng thử lại',
      );
    });

    it.each([
      ['INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng'],
      [
        'LOGIN_LOCKED',
        'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút',
      ],
      ['AUTH_UNAVAILABLE', 'Hệ thống đang bận. Vui lòng thử lại sau'],
    ])(
      'shows friendly copy for %s and never saves tokens',
      async (code, copy) => {
        (authService.loginApi as jest.Mock).mockRejectedValueOnce(
          new Error(code),
        );
        const { result } = renderLogin();

        await act(async () => {
          await result.current.login(credentials).catch(() => undefined);
        });

        expect(result.current.error?.message).toBe(copy);
        expect(tokenManager.saveTokens).not.toHaveBeenCalled();

        act(() => result.current.clearError());
        expect(result.current.error).toBeNull();
      },
    );
  });

  describe('useLogout', () => {
    it('clears credentials and removes auth cache even if server fails', async () => {
      (authService.logoutApi as jest.Mock).mockRejectedValueOnce(
        new Error('Server error revoking token'),
      );

      const { queryClient, Wrapper } = createTestWrapper();
      queryClient.setQueryData(authQueryKeys.currentUser(), { id: 'u-1' });

      let hookResult!: ReturnType<typeof useLogout>;

      function TestComponent() {
        hookResult = useLogout();
        return null;
      }

      await act(async () => {
        ReactTestRenderer.create(
          <Wrapper>
            <TestComponent />
          </Wrapper>,
        );
      });

      await act(async () => {
        await hookResult.logout();
      });

      expect(tokenManager.clearTokens).toHaveBeenCalled();
      expect(queryClient.getQueryData(authQueryKeys.currentUser())).toBeNull();
    });

    it('does not show the previous account coins to the next account', async () => {
      (getWalletApi as jest.Mock)
        .mockResolvedValueOnce({ balance: 495 })
        .mockResolvedValueOnce({ balance: 0 });
      const { queryClient, Wrapper } = createTestWrapper();
      // Như app thật: dữ liệu còn mới thì không tự tải lại
      queryClient.setDefaultOptions({ queries: { staleTime: Infinity } });
      queryClient.setQueryData(authQueryKeys.currentUser(), { id: 'u-1' });

      let logout!: () => Promise<void>;
      let coins!: number;
      // Giống MainNavigator: ví luôn mount, chỉ bật khi đã đăng nhập
      function TestComponent() {
        logout = useLogout().logout;
        const { user } = useCurrentUser({ enabled: false });
        coins = useWallet(!!user).coins;
        return null;
      }
      await act(async () => {
        ReactTestRenderer.create(
          <Wrapper>
            <TestComponent />
          </Wrapper>,
        );
      });
      expect(coins).toBe(495);

      await act(async () => logout());
      await act(async () => {
        queryClient.setQueryData(authQueryKeys.currentUser(), { id: 'u-2' });
      });

      expect(getWalletApi).toHaveBeenCalledTimes(2);
      expect(coins).toBe(0);
    });
  });

  describe('useCurrentUser', () => {
    it('fetches current user and returns auth state', async () => {
      (authService.getCurrentUserApi as jest.Mock).mockResolvedValueOnce({
        id: 'u-current',
        email: 'current@jujistu.app',
      });

      const { Wrapper } = createTestWrapper();
      let hookResult!: IUseCurrentUserResult;

      function TestComponent() {
        hookResult = useCurrentUser();
        return null;
      }

      await act(async () => {
        ReactTestRenderer.create(
          <Wrapper>
            <TestComponent />
          </Wrapper>,
        );
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(hookResult.user?.id).toBe('u-current');
      expect(hookResult.isAuthenticated).toBe(true);
    });
  });

  describe('useAuthSession', () => {
    it('initializes to unauthenticated state when no token is found', async () => {
      (tokenManager.getAccessToken as jest.Mock).mockResolvedValueOnce(null);

      const { Wrapper } = createTestWrapper();
      let hookResult!: ReturnType<typeof useAuthSession>;

      function TestComponent() {
        hookResult = useAuthSession();
        return null;
      }

      await act(async () => {
        ReactTestRenderer.create(
          <Wrapper>
            <TestComponent />
          </Wrapper>,
        );
      });

      await act(async () => {
        await Promise.resolve();
      });

      expect(hookResult.isInitializing).toBe(false);
      expect(hookResult.isAuthenticated).toBe(false);
      expect(hookResult.user).toBeNull();
    });

    it('loads current user when token exists', async () => {
      (tokenManager.getAccessToken as jest.Mock).mockResolvedValueOnce(
        'valid-token',
      );
      (authService.getCurrentUserApi as jest.Mock).mockResolvedValueOnce({
        id: 'u-persisted',
        email: 'persisted@jujistu.app',
        displayName: 'Persisted User',
      });

      const { Wrapper } = createTestWrapper();
      let hookResult!: ReturnType<typeof useAuthSession>;

      function TestComponent() {
        hookResult = useAuthSession();
        return null;
      }

      await act(async () => {
        ReactTestRenderer.create(
          <Wrapper>
            <TestComponent />
          </Wrapper>,
        );
      });

      // Flush token check
      await act(async () => {
        await Promise.resolve();
      });

      // Flush current user query
      await act(async () => {
        await Promise.resolve();
      });

      expect(hookResult.isInitializing).toBe(false);
      expect(hookResult.isAuthenticated).toBe(true);
      expect(hookResult.user?.email).toBe('persisted@jujistu.app');
    });
  });

  describe('useCurrentUser retry policy', () => {
    // Dùng QueryClient thật của app (retry mặc định 2), chỉ bỏ thời gian chờ giữa các lần retry
    async function renderUntilSettled() {
      const queryClient = createQueryClient();
      queryClient.setDefaultOptions({
        ...queryClient.getDefaultOptions(),
        queries: { ...queryClient.getDefaultOptions().queries, retryDelay: 0 },
      });
      let hookResult!: IUseCurrentUserResult;
      function TestComponent() {
        hookResult = useCurrentUser({ enabled: true });
        return null;
      }

      await act(async () => {
        ReactTestRenderer.create(
          <QueryClientProvider client={queryClient}>
            <TestComponent />
          </QueryClientProvider>,
        );
      });
      for (let tick = 0; tick < 20 && !hookResult.isError; tick += 1) {
        await act(async () => {
          const { promise, resolve } = Promise.withResolvers<void>();
          setTimeout(resolve, 0);
          await promise;
        });
      }
      return hookResult;
    }

    it('does not retry /me when the session is rejected (401)', async () => {
      (authService.getCurrentUserApi as jest.Mock).mockRejectedValue(
        new AuthenticationError('Unauthorized'),
      );

      const result = await renderUntilSettled();

      expect(result.isError).toBe(true);
      expect(result.isLoading).toBe(false);
      expect(authService.getCurrentUserApi).toHaveBeenCalledTimes(1);
    });

    it('still retries /me twice on network errors', async () => {
      (authService.getCurrentUserApi as jest.Mock).mockRejectedValue(
        new NetworkError('offline'),
      );

      const result = await renderUntilSettled();

      expect(result.isError).toBe(true);
      expect(authService.getCurrentUserApi).toHaveBeenCalledTimes(3);
    });
  });
});
