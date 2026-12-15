import { RegisterScreen } from '@jujistu/features/auth';
import { AppButton, AppCheckbox, AppInputField } from '@jujistu/ui';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import * as authService from '../src/features/auth/services/auth-service';

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

jest.mock('../src/features/auth/services/auth-service', () => ({
  registerApi: jest.fn(),
  loginApi: jest.fn(),
  getCurrentUserApi: jest.fn(),
}));

jest.mock('@jujistu/shared/services/api', () => {
  const actual = jest.requireActual('@jujistu/shared/services/api');
  return {
    ...actual,
    tokenManager: {
      saveTokens: jest.fn().mockResolvedValue(undefined),
      clearTokens: jest.fn().mockResolvedValue(undefined),
    },
  };
});

function renderRegisterScreen(onLogin?: () => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
          <RegisterScreen onLogin={onLogin} />
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  return tree;
}

function fill(
  tree: ReactTestRenderer.ReactTestRenderer,
  values: [string, string, string, string],
) {
  const inputs = tree.root.findAllByType(AppInputField);
  act(() => {
    values.forEach((value, index) => inputs[index].props.onChangeText(value));
  });
}

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the four fields with icons and keeps submit disabled', () => {
    const tree = renderRegisterScreen();
    const inputs = tree.root.findAllByType(AppInputField);

    expect(inputs.map(input => input.props.leadingIcon)).toEqual([
      'user',
      'mail',
      'phone',
      'lock',
    ]);
    expect(inputs[3].props.secureTextEntry).toBe(true);
    expect(tree.root.findByType(AppCheckbox).props.checked).toBe(false);
    expect(tree.root.findByType(AppButton).props.disabled).toBe(true);
  });

  it('needs the consent box before submit is enabled', () => {
    const tree = renderRegisterScreen();
    fill(tree, ['Test User', 'a@b.co', '', 'password1']);
    expect(tree.root.findByType(AppButton).props.disabled).toBe(true);

    act(() => tree.root.findByType(AppCheckbox).props.onValueChange(true));
    expect(tree.root.findByType(AppButton).props.disabled).toBe(false);
  });

  it.each([
    ['not-an-email', '', 'password1', 'Định dạng email không đúng'],
    ['a@b.co', '12ab', 'password1', 'Số điện thoại không hợp lệ'],
    ['a@b.co', '', 'short', 'Mật khẩu cần ít nhất 8 ký tự'],
  ])(
    'rejects %s / %s / %s on the client',
    async (email, phone, password, message) => {
      const tree = renderRegisterScreen();
      fill(tree, ['Test User', email, phone, password]);
      act(() => tree.root.findByType(AppCheckbox).props.onValueChange(true));
      await act(async () => {
        await tree.root.findByType(AppButton).props.onPress();
      });

      expect(JSON.stringify(tree.toJSON())).toContain(message);
      expect(authService.registerApi).not.toHaveBeenCalled();
    },
  );

  it('registers with a normalized email and optional phone, then signs in', async () => {
    (authService.registerApi as jest.Mock).mockResolvedValue({ id: 'us_1' });
    (authService.loginApi as jest.Mock).mockResolvedValue({
      accessToken: 'a',
      refreshToken: 'r',
    });
    (authService.getCurrentUserApi as jest.Mock).mockResolvedValue({
      id: 'us_1',
      email: 'a@b.co',
      displayName: 'Test User',
      phone: '0912345678',
    });
    const tree = renderRegisterScreen();
    fill(tree, [' Test User ', ' A@B.co ', '0912 345 678', 'password1']);
    act(() => tree.root.findByType(AppCheckbox).props.onValueChange(true));

    await act(async () => {
      await tree.root.findByType(AppButton).props.onPress();
    });

    expect(authService.registerApi).toHaveBeenCalledWith({
      email: 'a@b.co',
      fullName: 'Test User',
      password: 'password1',
      phone: '0912345678',
    });
    expect(authService.loginApi).toHaveBeenCalledWith({
      email: 'a@b.co',
      password: 'password1',
    });
  });

  it('shows the duplicate-email message from the backend', async () => {
    (authService.registerApi as jest.Mock).mockRejectedValue(
      new Error('EMAIL_EXISTS'),
    );
    const tree = renderRegisterScreen();
    fill(tree, ['Test User', 'a@b.co', '', 'password1']);
    act(() => tree.root.findByType(AppCheckbox).props.onValueChange(true));

    await act(async () => {
      await tree.root.findByType(AppButton).props.onPress();
    });

    expect(JSON.stringify(tree.toJSON())).toContain(
      'Email này đã được đăng ký. Vui lòng đăng nhập',
    );
    expect(authService.loginApi).not.toHaveBeenCalled();
  });

  it('goes back to login from the footer link', () => {
    const onLogin = jest.fn();
    const tree = renderRegisterScreen(onLogin);
    const link = tree.root.findByProps({
      accessibilityLabel: 'Quay lại đăng nhập',
    });
    act(() => link.props.onPress());
    expect(onLogin).toHaveBeenCalledTimes(1);
  });
});
