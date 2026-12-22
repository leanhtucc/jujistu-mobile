import { HomeScreen } from '@jujistu/features/home';
import { QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createHomeQueryClient } from './__mocks__/data/home';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 843 },
  insets: { top: 44, right: 0, bottom: 20, left: 0 },
};

describe('HomeScreen composition', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('composes the account header and the redesigned Home sections', () => {
    let tree: ReturnType<typeof ReactTestRenderer.create> | null = null;

    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen
              user={{
                displayName: 'Mardust Vuong',
                avatarUrl: null,
              }}
            />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const text = tree!.root
      .findAllByType(Text)
      .map(node => node.props.children)
      .filter(value => typeof value === 'string');

    expect(text).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^(THỨ|CHỦ) .* · \d{2}\/\d{2}$/),
        '12.500',
        'Lịch giải',
        'Phát lại & highlight',
        'Tin tức',
      ]),
    );

    act(() => {
      tree!.unmount();
    });
  });

  it('reports ready only after layout, background, and initial hero settle', () => {
    const onReady = jest.fn();
    let tree: ReturnType<typeof ReactTestRenderer.create> | null = null;

    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen
              onReady={onReady}
              user={{ displayName: 'Mardust Vuong', avatarUrl: null }}
            />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const rootLayout = tree!.root
      .findAllByType(View)
      .find(node => typeof node.props.onLayout === 'function')!;
    const images = tree!.root.findAllByType(Image);
    const initialHero = images.find(
      image =>
        image.props.source ===
          require('../assets/image/banners/hero_shop_gi.jpg') &&
        typeof image.props.onLoad === 'function',
    )!;
    const background = images.find(
      image =>
        (image.props.source ===
          require('../assets/image/backgrounds/bg_home.png') ||
          image.props.source ===
            require('../assets/image/backgrounds/bg_home_tablet.png')) &&
        typeof image.props.onLoad === 'function' &&
        typeof image.props.onError === 'function',
    )!;

    act(() => {
      rootLayout.props.onLayout();
    });
    expect(onReady).not.toHaveBeenCalled();

    act(() => {
      initialHero.props.onLoad();
    });
    expect(onReady).not.toHaveBeenCalled();

    act(() => {
      background.props.onLoad();
    });
    expect(onReady).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
  });

  it('renders the tablet Home background on a tablet viewport', () => {
    let tree: ReturnType<typeof ReactTestRenderer.create> | null = null;

    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider
            initialMetrics={{
              frame: { x: 0, y: 0, width: 1280, height: 800 },
              insets: { top: 24, right: 0, bottom: 20, left: 0 },
            }}
          >
            <HomeScreen
              user={{ displayName: 'Mardust Vuong', avatarUrl: null }}
            />
          </SafeAreaProvider>
        </QueryClientProvider>,
      );
    });

    const images = tree!.root.findAllByType(Image);
    const background = images.find(
      image =>
        image.props.source ===
        require('../assets/image/backgrounds/bg_home_tablet.png'),
    );

    expect(background).toBeDefined();
    expect(background!.props.resizeMode).toBe('contain');

    act(() => {
      tree!.unmount();
    });
  });
});
