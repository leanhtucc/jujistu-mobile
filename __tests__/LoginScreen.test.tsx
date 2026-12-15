import { LoginScreen } from '@jujistu/features/auth';
import { AppButton, AppInputField } from '@jujistu/ui';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from 'react-native';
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

function renderLoginScreen(props: { onRegister?: () => void } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
          <LoginScreen onRegister={props.onRegister} />
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  return tree;
}

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders email and password inputs with a disabled submit button when empty', () => {
    const tree = renderLoginScreen();
    const [input, passwordInput] = tree.root.findAllByType(AppInputField);
    const button = tree.root.findByType(AppButton);

    expect(passwordInput.props.placeholder).toBe('Mật khẩu');
    expect(passwordInput.props.secureTextEntry).toBe(true);
    expect(passwordInput.props.leadingIcon).toBe('lock');
    expect(input.props.placeholder).toBe('Email');
    expect(input.props.autoFocus).toBe(true);
    expect(input.props.leadingIcon).toBe('mail');
    expect(input.props.size).toBe('md');
    expect(button.props.disabled).toBe(true);
    expect(button.props.label).toBe('Đăng Nhập');
    expect(button.props.size).toBe('md');
    expect(StyleSheet.flatten(button.props.labelStyle)).toMatchObject({
      fontSize: 18,
      lineHeight: 24,
    });
    expect(tree.root.findByType(KeyboardAvoidingView).props.behavior).toBe(
      Platform.OS === 'ios' ? 'padding' : 'height',
    );
  });

  it('shows validation error when invalid email format is entered and submitted', () => {
    const tree = renderLoginScreen();
    const [input, passwordInput] = tree.root.findAllByType(AppInputField);
    const button = tree.root.findByType(AppButton);

    act(() => {
      input.props.onChangeText('invalid-email');
      passwordInput.props.onChangeText('secret-pass');
    });

    expect(button.props.disabled).toBe(false);

    act(() => {
      button.props.onPress();
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Định dạng email không đúng. Vui lòng kiểm tra lại');
    expect(authService.loginApi).not.toHaveBeenCalled();

    const error = tree.root
      .findAllByType(Text)
      .find(node => node.props.accessibilityLiveRegion === 'polite');
    expect(error).toBeDefined();
    expect(StyleSheet.flatten(error!.props.style)).toMatchObject({
      lineHeight: 20,
      marginLeft: 4,
    });
    const ancestorGaps: number[] = [];
    let ancestor = error!.parent;
    while (ancestor) {
      const gap = StyleSheet.flatten(ancestor.props.style)?.gap;
      if (typeof gap === 'number') ancestorGaps.push(gap);
      ancestor = ancestor.parent;
    }
    expect(ancestorGaps).toEqual(expect.arrayContaining([12, 18]));
  });

  it('shows validation error on blur if email is invalid', () => {
    const tree = renderLoginScreen();
    const [input] = tree.root.findAllByType(AppInputField);

    act(() => {
      input.props.onChangeText('invalid-email-format');
    });

    act(() => {
      input.props.onBlur();
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Định dạng email không đúng. Vui lòng kiểm tra lại');
  });

  it('keeps submit disabled until a password is entered', () => {
    const tree = renderLoginScreen();
    const [input, passwordInput] = tree.root.findAllByType(AppInputField);

    act(() => {
      input.props.onChangeText('user@example.com');
    });
    expect(tree.root.findByType(AppButton).props.disabled).toBe(true);

    act(() => {
      passwordInput.props.onChangeText('secret-pass');
    });
    expect(tree.root.findByType(AppButton).props.disabled).toBe(false);
  });

  it('logs in with the normalized email and password, then loads the profile', async () => {
    (authService.loginApi as jest.Mock).mockResolvedValueOnce({
      accessToken: 'a',
      refreshToken: 'r',
    });
    (authService.getCurrentUserApi as jest.Mock).mockResolvedValueOnce({
      id: 'us_1',
      email: 'test.user@example.com',
      displayName: 'Test User',
    });

    const tree = renderLoginScreen();
    const [input, passwordInput] = tree.root.findAllByType(AppInputField);

    act(() => {
      input.props.onChangeText('  Test.User@Example.com ');
      passwordInput.props.onChangeText('secret-pass');
    });

    await act(async () => {
      tree.root.findByType(AppButton).props.onPress();
    });

    expect(authService.loginApi).toHaveBeenCalledWith({
      email: 'test.user@example.com',
      password: 'secret-pass',
    });
    expect(authService.getCurrentUserApi).toHaveBeenCalledTimes(1);
  });

  it('shows the friendly message when the credentials are wrong', async () => {
    (authService.loginApi as jest.Mock).mockRejectedValueOnce(
      new Error('INVALID_CREDENTIALS'),
    );

    const tree = renderLoginScreen();
    const [input, passwordInput] = tree.root.findAllByType(AppInputField);

    act(() => {
      input.props.onChangeText('user@example.com');
      passwordInput.props.onChangeText('wrong-pass');
    });

    await act(async () => {
      tree.root.findByType(AppButton).props.onPress();
    });

    expect(JSON.stringify(tree.toJSON())).toContain(
      'Email hoặc mật khẩu không đúng',
    );
  });

  it('opens registration from the sign-up link', () => {
    const onRegister = jest.fn();
    const tree = renderLoginScreen({ onRegister });

    act(() => {
      tree.root
        .findByProps({ accessibilityLabel: 'Đăng ký tài khoản mới' })
        .props.onPress();
    });

    expect(onRegister).toHaveBeenCalledTimes(1);
  });

  it('submits from the keyboard Enter key on the password field', async () => {
    (authService.loginApi as jest.Mock).mockRejectedValueOnce(
      new Error('INVALID_CREDENTIALS'),
    );
    const tree = renderLoginScreen();
    const [input, passwordInput] = tree.root.findAllByType(AppInputField);

    act(() => {
      input.props.onChangeText('user@example.com');
      passwordInput.props.onChangeText('secret-pass');
    });
    expect(passwordInput.props.returnKeyType).toBe('go');

    await act(async () => {
      passwordInput.props.onSubmitEditing();
    });

    expect(authService.loginApi).toHaveBeenCalledWith({
      email: 'user@example.com',
      password: 'secret-pass',
    });
  });
});
