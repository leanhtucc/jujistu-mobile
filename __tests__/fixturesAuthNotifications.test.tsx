/**
 * Proves the auth and notifications fixtures type-check and drive the real code.
 * Auth: real service + real hooks, only apiRequest and tokenManager are mocked.
 * Notifications: real useNotifications and NotificationCenter fed with fixture lists.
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
import {
  NotificationCenter,
  useNotifications,
} from '@jujistu/features/notifications';
import {
  apiRequest,
  AUTH_API_PATHS,
  tokenManager,
} from '@jujistu/shared/services/api';

import { authQueryKeys } from '../src/features/auth/hooks/auth-query-keys';
import { useDeleteAccount } from '../src/features/auth/hooks/use-delete-account';
import { useLogin } from '../src/features/auth/hooks/use-login';
import { useRequestOtp } from '../src/features/auth/hooks/use-request-otp';
import { useVerifyOtp } from '../src/features/auth/hooks/use-verify-otp';
import * as authService from '../src/features/auth/services/auth-service';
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

describe('auth fixtures: service normalization', () => {
  it('normalizes every happy-path envelope into the domain fixtures', async () => {
    mockApi
      .mockResolvedValueOnce(A.RESPONSE_REQUEST_OTP)
      .mockResolvedValueOnce(A.RESPONSE_REQUEST_OTP_NEAR_EXPIRY)
      .mockResolvedValueOnce(A.RESPONSE_VERIFY_OTP)
      .mockResolvedValueOnce(A.RESPONSE_LOGIN)
      .mockResolvedValueOnce(A.RESPONSE_REGISTER)
      .mockResolvedValueOnce(A.RESPONSE_REFRESH)
      .mockResolvedValueOnce(A.RESPONSE_ME)
      .mockResolvedValueOnce(A.RESPONSE_ME_SNAKE_NO_AVATAR)
      .mockResolvedValueOnce(A.RESPONSE_LOGOUT)
      .mockResolvedValueOnce(A.RESPONSE_DELETE_ACCOUNT);

    expect(await authService.requestOtp(A.REQUEST_OTP_PAYLOAD)).toEqual(
      A.OTP_CHALLENGE,
    );
    expect(await authService.requestOtp(A.REQUEST_OTP_PAYLOAD)).toEqual(
      A.OTP_CHALLENGE_NEAR_EXPIRY,
    );
    expect(await authService.verifyOtp(A.VERIFY_OTP_VALID)).toEqual(
      A.SESSION_PRIMARY,
    );
    expect(await authService.login(A.LOGIN_CREDENTIALS)).toEqual(
      A.SESSION_PRIMARY,
    );
    expect(await authService.register(A.REGISTER_PAYLOAD)).toEqual({
      user: A.USER_SECONDARY,
      ...A.TOKENS,
    });
    expect(await authService.refreshSession(A.TOKENS.refreshToken)).toEqual(
      A.TOKENS_REFRESHED,
    );
    expect(await authService.getCurrentUser()).toEqual(A.USER_PRIMARY);
    expect(await authService.getCurrentUser()).toEqual(A.USER_NO_AVATAR);
    await expect(authService.logout()).resolves.toBeUndefined();
    expect(await authService.deleteAccount()).toEqual(
      A.RESPONSE_DELETE_ACCOUNT,
    );
    expect(mockApi).toHaveBeenLastCalledWith(
      AUTH_API_PATHS.deleteAccount,
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it.each([
    ['tokens with a blank access_token', A.RESPONSE_MALFORMED_TOKENS, 'login'],
    ['a session without user', A.RESPONSE_SESSION_WITHOUT_USER, 'verifyOtp'],
    [
      'a challenge with a non-numeric expiry',
      A.RESPONSE_MALFORMED_CHALLENGE,
      'requestOtp',
    ],
    ['a user with an empty id', A.RESPONSE_MALFORMED_USER, 'getCurrentUser'],
  ] as const)('rejects %s', async (_label, response, method) => {
    mockApi.mockResolvedValueOnce(response);
    const call =
      method === 'login'
        ? authService.login(A.LOGIN_CREDENTIALS)
        : method === 'verifyOtp'
        ? authService.verifyOtp(A.VERIFY_OTP_VALID)
        : method === 'requestOtp'
        ? authService.requestOtp(A.REQUEST_OTP_PAYLOAD)
        : authService.getCurrentUser();
    await expect(call).rejects.toThrow(/Malformed/);
  });

  it('propagates transport errors for each failure fixture', async () => {
    const errors = [
      A.makeWrongOtpError(),
      A.makeExpiredOtpError(),
      A.makeUnauthorizedError(),
      A.makeValidationError(),
      A.makeNetworkError(),
    ];
    for (const error of errors) {
      mockApi.mockRejectedValueOnce(error);
      await expect(authService.verifyOtp(A.VERIFY_OTP_WRONG)).rejects.toBe(
        error,
      );
    }
    expect(A.makeNetworkError().code).toBe('NETWORK_ERROR');
    expect(A.makeUnauthorizedError().status).toBe(401);
  });

  it('propagates a delete-account failure instead of faking an acknowledgement', async () => {
    const error = A.makeNetworkError();
    mockApi.mockRejectedValueOnce(error);
    await expect(authService.deleteAccount()).rejects.toBe(error);
  });
});

describe('auth fixtures: hooks', () => {
  it('useLogin saves tokens and seeds currentUser for a no-avatar user', async () => {
    mockApi.mockResolvedValueOnce(A.makeSessionResponse(A.USER_NO_AVATAR));
    const { queryClient, result } = renderAuthHook(useLogin);

    await act(async () => {
      await result.current.login(A.LOGIN_CREDENTIALS);
    });

    expect(tokenManager.saveTokens).toHaveBeenCalledWith(A.TOKENS);
    expect(queryClient.getQueryData(authQueryKeys.currentUser())).toEqual(
      A.USER_NO_AVATAR,
    );
  });

  it('useLogin surfaces a 401 and clearError resets it without saving tokens', async () => {
    mockApi.mockRejectedValueOnce(A.makeUnauthorizedError());
    const { result } = renderAuthHook(useLogin);

    await act(async () => {
      await result.current.login(A.LOGIN_CREDENTIALS).catch(() => undefined);
    });
    expect(result.current.error?.message).toBe('Unauthorized');
    expect(tokenManager.saveTokens).not.toHaveBeenCalled();

    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });

  it('useVerifyOtp exposes the wrong-OTP error and keeps the cache empty', async () => {
    mockApi.mockRejectedValueOnce(A.makeWrongOtpError());
    const { queryClient, result } = renderAuthHook(useVerifyOtp);

    await act(async () => {
      await result.current.verifyOtp(A.VERIFY_OTP_WRONG).catch(() => undefined);
    });

    expect(result.current.error?.message).toMatch(/OTP/);
    expect(
      queryClient.getQueryData(authQueryKeys.currentUser()),
    ).toBeUndefined();
  });

  it('useRequestOtp surfaces a network failure', async () => {
    mockApi.mockRejectedValueOnce(A.makeNetworkError());
    const { result } = renderAuthHook(useRequestOtp);

    await act(async () => {
      await result.current
        .requestOtp(A.REQUEST_OTP_PAYLOAD)
        .catch(() => undefined);
    });

    expect(result.current.error?.message).toBe('Network request failed');
  });

  it('useDeleteAccount rejects but still clears tokens and auth caches when the API fails', async () => {
    mockApi.mockRejectedValueOnce(A.makeNetworkError());
    const { queryClient, result } = renderAuthHook(useDeleteAccount);
    queryClient.setQueryData(authQueryKeys.currentUser(), A.USER_SECONDARY);

    await act(async () => {
      await expect(result.current.deleteAccount()).rejects.toBeDefined();
    });

    expect(tokenManager.clearTokens).toHaveBeenCalled();
    expect(
      queryClient.getQueryData(authQueryKeys.currentUser()),
    ).toBeUndefined();
    expect(result.current.isSuccess).toBe(false);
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
          onSelect={onSelect}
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

  it('covers every NotificationTarget type and tournament tab', () => {
    const types = new Set(N.TARGETS.map(target => target.type));
    expect(types).toEqual(new Set(['tournament', 'missions', 'shop']));
    expect(
      N.TARGETS.flatMap(t => (t.type === 'tournament' ? [t.tab] : [])),
    ).toEqual(['Lịch thi đấu', 'Kết quả', 'Tổng sắp']);
    expect(N.NOTIFICATIONS_ALL_TARGETS.map(n => n.target.type)).toEqual([
      'tournament',
      'missions',
      'shop',
    ]);
    expect(N.UNREAD_IDS.length).toBeLessThan(
      N.NOTIFICATIONS_ALL_TARGETS.length,
    );
  });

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

  it('useNotifications select reports every fixture target and closes the centre', () => {
    const result = {} as { current: ReturnType<typeof useNotifications> };
    function Probe() {
      result.current = useNotifications();
      return null;
    }
    act(() => {
      ReactTestRenderer.create(<Probe />);
    });
    expect(result.current.hasUnread).toBe(true);
    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);
    expect(result.current.hasUnread).toBe(false);

    for (const item of N.NOTIFICATIONS_ALL_TARGETS) {
      const onNavigate = jest.fn();
      act(() => result.current.select(item, onNavigate));
      expect(onNavigate).toHaveBeenCalledWith(item.target);
      expect(result.current.isOpen).toBe(false);
    }
    // select without a navigate callback must not throw
    expect(() =>
      act(() => result.current.select(N.NOTIFICATION_SHOP)),
    ).not.toThrow();
  });
});
