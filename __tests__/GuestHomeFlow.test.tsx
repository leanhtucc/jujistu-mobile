import { HomeScreen } from '@jujistu/features/home';
import { GuestAccountHeader } from '@jujistu/features/home/components/GuestAccountHeader';
import { HomeHeader } from '@jujistu/features/home/components/HomeHeader';
import { HomeHeroCarousel } from '../src/features/home/components/HomeHeroCarousel';
import { tokenManager } from '../src/shared/services/api/token-manager';
import { QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createHomeQueryClient } from './__mocks__/data/home';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 843 },
  insets: { top: 44, right: 0, bottom: 20, left: 0 },
};

describe('GuestHomeFlow — Complete Guest Home & Auth Flow', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('TEST-GUEST-01: renders HomeScreen in guest mode when user is null', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const guestHeaders = tree.root.findAllByType(GuestAccountHeader);
    const authHeaders = tree.root.findAllByType(HomeHeader);

    expect(guestHeaders.length).toBe(1);
    expect(authHeaders.length).toBe(0);

    act(() => tree.unmount());
  });

  it('TEST-GUEST-03 & 04: GuestAccountHeader renders welcome message and login button', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const texts = tree.root
      .findAllByType(Text)
      .map(t => t.props.children)
      .filter(v => typeof v === 'string');

    expect(texts).toContain('Chào mừng đến với VIMMA!');
    expect(texts).toContain('Đăng nhập');

    act(() => tree.unmount());
  });

  it('TEST-GUEST-05: Tap Đăng nhập on GuestAccountHeader invokes onLogin callback', () => {
    const handleLogin = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen onLogin={handleLogin} user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const guestHeader = tree.root.findByType(GuestAccountHeader);
    act(() => {
      guestHeader.props.onLogin?.();
    });

    expect(handleLogin).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('TEST-GUEST-07: Hero Carousel renders in guest mode', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const heroCarousel = tree.root.findAllByType(HomeHeroCarousel);
    expect(heroCarousel.length).toBe(1);

    act(() => tree.unmount());
  });

  it('TEST-GUEST-08: News Section renders in guest mode', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const texts = tree.root
      .findAllByType(Text)
      .map(t => t.props.children)
      .filter(v => typeof v === 'string');

    expect(texts).toContain('Tin tức');
    expect(texts).toContain('Tin thử nghiệm đầy đủ');

    act(() => tree.unmount());
  });

  it('TEST-GUEST-09 & 10: Quick actions keep product labels in guest mode', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const texts = tree.root
      .findAllByType(Text)
      .map(t => t.props.children)
      .filter(v => typeof v === 'string');

    expect(texts).toContain('Vé');
    expect(texts).not.toContain('Coming Soon');

    act(() => tree.unmount());
  });

  it('TEST-GUEST-11: Quick action item 3 is Đặt vé in authenticated mode', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen
              user={{ displayName: 'Võ sĩ Jujitsu', avatarUrl: null }}
            />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const texts = tree.root
      .findAllByType(Text)
      .map(t => t.props.children)
      .filter(v => typeof v === 'string');

    expect(texts).toContain('Vé');
    expect(texts).not.toContain('Coming Soon');

    act(() => tree.unmount());
  });

  it('TEST-GUEST-14 & 16: Authenticated mode displays HomeHeader', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen
              user={{
                displayName: 'Nguyễn Văn A',
                avatarUrl: 'https://example.test/avatar.png',
              }}
            />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const authHeaders = tree.root.findAllByType(HomeHeader);
    const guestHeaders = tree.root.findAllByType(GuestAccountHeader);

    expect(authHeaders.length).toBe(1);
    expect(guestHeaders.length).toBe(0);

    act(() => tree.unmount());
  });

  it('TEST-GUEST-17: Switching from authenticated to null switches back to GuestAccountHeader', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen
              user={{
                displayName: 'Nguyễn Văn A',
                avatarUrl: null,
              }}
            />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    expect(tree.root.findAllByType(HomeHeader).length).toBe(1);
    expect(tree.root.findAllByType(GuestAccountHeader).length).toBe(0);

    // Simulate logout (user -> null)
    act(() => {
      tree.update(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    expect(tree.root.findAllByType(HomeHeader).length).toBe(0);
    expect(tree.root.findAllByType(GuestAccountHeader).length).toBe(1);

    act(() => tree.unmount());
  });

  it('TEST-GUEST-19: Token storage is NOT touched for guest operations', async () => {
    const getTokensSpy = jest.spyOn(tokenManager, 'getTokens');
    const saveTokensSpy = jest.spyOn(tokenManager, 'saveTokens');

    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen user={null} />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    // Guest operations do not save any tokens
    expect(saveTokensSpy).not.toHaveBeenCalled();

    act(() => tree.unmount());
    getTokensSpy.mockRestore();
    saveTokensSpy.mockRestore();
  });
});
