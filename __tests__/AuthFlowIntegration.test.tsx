import { useAuthSession } from '@jujistu/features/auth';
import { tokenManager } from '@jujistu/shared/services/api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { authQueryKeys } from '../src/features/auth/hooks/auth-query-keys';
import * as authService from '../src/features/auth/services/auth-service';

jest.mock('@jujistu/shared/services/api', () => {
  const actual = jest.requireActual('@jujistu/shared/services/api');
  return {
    ...actual,
    tokenManager: {
      getAccessToken: jest.fn(),
      saveTokens: jest.fn().mockResolvedValue(undefined),
      clearTokens: jest.fn().mockResolvedValue(undefined),
    },
  };
});

jest.mock('../src/features/auth/services/auth-service', () => ({
  getCurrentUserApi: jest.fn(),
}));

function TestConsumer({
  onStateChange,
}: {
  onStateChange: (state: ReturnType<typeof useAuthSession>) => void;
}) {
  const state = useAuthSession();
  React.useEffect(() => {
    onStateChange(state);
  }, [state, onStateChange]);
  return null;
}

describe('AuthFlowIntegration & useAuthSession', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('starts initializing and resolves to unauthenticated state when no token exists', async () => {
    (tokenManager.getAccessToken as jest.Mock).mockResolvedValueOnce(null);

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    let latestState: ReturnType<typeof useAuthSession> | undefined;
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <TestConsumer onStateChange={s => (latestState = s)} />
        </QueryClientProvider>,
      );
    });

    // Initially initializing
    expect(latestState?.isInitializing).toBe(true);
    expect(latestState?.isAuthenticated).toBe(false);

    await act(async () => {
      await Promise.resolve();
    });

    // Resolves to unauthenticated state (AuthNavigator)
    expect(latestState?.isInitializing).toBe(false);
    expect(latestState?.isAuthenticated).toBe(false);
    expect(latestState?.user).toBeNull();

    act(() => {
      tree.unmount();
    });
  });

  it('resolves to authenticated state when a valid token and user session exist', async () => {
    (tokenManager.getAccessToken as jest.Mock).mockResolvedValueOnce(
      'stored-valid-token',
    );

    const mockUser = {
      id: 'usr-champion-1',
      email: 'champion@jujistu.vn',
      displayName: 'Champion',
    };

    (authService.getCurrentUserApi as jest.Mock).mockResolvedValue(mockUser);

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });

    // Pre-seed query cache with user data (as saved during login/verify)
    queryClient.setQueryData(authQueryKeys.currentUser(), mockUser);

    let latestState: ReturnType<typeof useAuthSession> | undefined;
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <TestConsumer onStateChange={s => (latestState = s)} />
        </QueryClientProvider>,
      );
    });

    await act(async () => {
      await Promise.resolve();
    });

    // Resolves to authenticated state (MainNavigator)
    expect(latestState?.isInitializing).toBe(false);
    expect(latestState?.isAuthenticated).toBe(true);
    expect(latestState?.user?.id).toBe('usr-champion-1');
    expect(latestState?.user?.displayName).toBe('Champion');

    act(() => {
      tree.unmount();
    });
  });
});
