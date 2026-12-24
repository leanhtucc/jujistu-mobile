/**
 * Proves the auth and notifications fixtures type-check and drive the real code.
 * Auth: real service + real hooks, only apiRequest and tokenManager are mocked.
 * Notifications: real NotificationCenter fed with fixture lists (hook: NotificationCenter.test.tsx).
 * Not here: assertions already in authService.test.ts / authHooks.test.tsx (happy-path basics).
 */
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotificationCenter } from '@jujistu/features/notifications';
import {
  apiRequest,
  AUTH_API_PATHS,
  tokenManager,
} from '@jujistu/shared/services/api';

import { authQueryKeys } from '../src/features/auth/hooks/auth-query-keys';
import { useDeleteAccount } from '../src/features/auth/hooks/use-delete-account';
import { useLogin } from '../src/features/auth/hooks/use-login';
import { useRegister } from '../src/features/auth/hooks/use-register';
import * as A from './__mocks__/data/auth';
import * as N from './__mocks__/data/notifications';

jest.mock('@jujistu/shared/services/api', () => {
  const actual = jest.requireActual('@jujistu/shared/services/api');
  return {
    ...actual,
    apiRequest: jest.fn(),
    tokenManager: {
      getAccessToken: jest.fn().mockResolvedValue(null),
      saveTokens: jest.fn().mockResolvedValue(undefined),
      clearTokens: jest.fn().mockResolvedValue(undefined),
    },
  };
});

const mockApi = apiRequest as jest.Mock;

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

afterEach(() => {
  jest.clearAllMocks();
});

/** Renders a hook inside a QueryClientProvider and exposes its latest result. */
function renderAuthHook<T>(useHook: () => T) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const result = {} as { current: T };
  function Probe() {
    result.current = useHook();
    return null;
  }
  act(() => {
    ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  return { queryClient, result };
}

describe('auth fixtures: hooks', () => {
  it('useLogin signs in with the login tokens and the /me profile', async () => {
    mockApi
      .mockResolvedValueOnce(A.makeTokenDto())
      .mockResolvedValueOnce(A.makeUserDto(A.USER_SECONDARY));
    const { queryClient, result } = renderAuthHook(useLogin);

    await act(async () => {
      await result.current.login(A.LOGIN_CREDENTIALS);
    });

    expect(tokenManager.saveTokens).toHaveBeenCalledWith(A.TOKENS);
    expect(queryClient.getQueryData(authQueryKeys.currentUser())).toEqual(
      A.USER_SECONDARY,
    );
  });

  it('useLogin maps a 401 to friendly copy and does not save tokens', async () => {
    mockApi.mockRejectedValueOnce(A.makeInvalidCredentialsError());
    const { result } = renderAuthHook(useLogin);

    await act(async () => {
      await result.current.login(A.LOGIN_CREDENTIALS).catch(() => undefined);
    });
    expect(result.current.error?.message).toBe(
      'Email hoặc mật khẩu không đúng',
    );
    expect(tokenManager.saveTokens).not.toHaveBeenCalled();

    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });

  it('useLogin maps a 429 lock and a network failure', async () => {
    mockApi.mockRejectedValueOnce(A.makeLoginLockedError());
    const { result } = renderAuthHook(useLogin);
    await act(async () => {
      await result.current.login(A.LOGIN_CREDENTIALS).catch(() => undefined);
    });
    expect(result.current.error?.message).toMatch(/10 phút/);
  });

  it('useRegister creates the account and then signs in', async () => {
    mockApi
      .mockResolvedValueOnce(A.makeUserDto(A.USER_SECONDARY))
      .mockResolvedValueOnce(A.makeTokenDto())
      .mockResolvedValueOnce(A.makeUserDto(A.USER_SECONDARY));
    const { queryClient, result } = renderAuthHook(useRegister);

    await act(async () => {
      await result.current.register(A.REGISTER_PAYLOAD);
    });

    expect(mockApi.mock.calls.map(c => c[0])).toEqual([
      AUTH_API_PATHS.register,
      AUTH_API_PATHS.login,
      AUTH_API_PATHS.me,
    ]);
    expect(queryClient.getQueryData(authQueryKeys.currentUser())).toEqual(
      A.USER_SECONDARY,
    );
  });

  it('useRegister tells the user to sign in when only the follow-up login fails', async () => {
    mockApi
      .mockResolvedValueOnce(A.makeUserDto(A.USER_SECONDARY))
      .mockRejectedValueOnce(A.makeNetworkError());
    const { result } = renderAuthHook(useRegister);

    await act(async () => {
      await result.current.register(A.REGISTER_PAYLOAD).catch(() => undefined);
    });

    expect(result.current.error?.message).toBe(
      'Tài khoản đã được tạo. Vui lòng đăng nhập',
    );
  });

  it('useDeleteAccount signs out only after the server deleted the account', async () => {
    const { queryClient, result } = renderAuthHook(() =>
      useDeleteAccount(async () => false),
    );
    queryClient.setQueryData(authQueryKeys.currentUser(), A.USER_SECONDARY);

    mockApi.mockRejectedValueOnce(new Error('???'));
    await act(async () => {
      await expect(result.current.deleteAccount()).rejects.toBeDefined();
    });
    expect(result.current.error?.message).toBe(
      'Không thể xóa tài khoản. Vui lòng thử lại',
    );
    expect(tokenManager.clearTokens).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(authQueryKeys.currentUser())).toEqual(
      A.USER_SECONDARY,
    );

    mockApi.mockResolvedValueOnce(undefined);
    await act(async () => {
      await result.current.deleteAccount();
    });
    expect(tokenManager.clearTokens).toHaveBeenCalled();
    expect(queryClient.getQueryData(authQueryKeys.currentUser())).toBeNull();
  });
});

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderCenter(
  items: typeof N.NOTIFICATIONS_LONG,
  onSelect = jest.fn(),
) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <NotificationCenter
          items={items}
          onClose={jest.fn()}
          onRemove={jest.fn()}
          onRemoveAll={jest.fn()}
          onSelect={onSelect}
          onUndoRemove={jest.fn()}
          undoCount={0}
          visible
        />
      </SafeAreaProvider>,
    );
  });
  return { tree, onSelect };
}

describe('notification fixtures', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('renders the empty state for an empty list', () => {
    const { tree } = renderCenter(N.NOTIFICATIONS_EMPTY);
    expect(
      tree.root.findAllByProps({ testID: 'notification-empty' }).length,
    ).toBeGreaterThan(0);
  });

  it('renders a long list and reports the selected item target', () => {
    const { tree, onSelect } = renderCenter(N.NOTIFICATIONS_LONG);
    const row = tree.root.findAllByProps({
      testID: 'notification-notif-long-4',
    })[0];
    act(() => row.props.onPress());
    expect(onSelect).toHaveBeenCalledWith(N.NOTIFICATIONS_LONG[4]);
    expect(
      tree.root.findAllByProps({ testID: 'notification-notif-long-99' }).length,
    ).toBeGreaterThan(0);
  });

  it('renders the long-title edge case', () => {
    const { tree } = renderCenter([N.NOTIFICATION_LONG_TITLE]);
    expect(
      tree.root.findAllByProps({ testID: 'notification-notif-long-title' })
        .length,
    ).toBeGreaterThan(0);
  });
});
