import { HomeScreen } from '@jujistu/features/home';
import { QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createHomeQueryClient } from './__mocks__/data/home';
import { HOME_TICKET_SESSION } from './__mocks__/data/home';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 843 },
  insets: { top: 44, right: 0, bottom: 20, left: 0 },
};

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders the Figma home content from the server data', () => {
    let tree: ReturnType<typeof ReactTestRenderer.create> | null = null;

    act(() => {
      tree = ReactTestRenderer.create(
        <QueryClientProvider client={createHomeQueryClient()}>
          <SafeAreaProvider initialMetrics={metrics}>
            <HomeScreen
              ticketSessions={[HOME_TICKET_SESSION]}
              user={{ displayName: 'Mardust Vuong', avatarUrl: null }}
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
        'Kết quả',
        'Vé',
        'Video',
        'GIẢI TIẾP THEO',
        'Giải Sắp Tới 2027',
        'Giải Thử Nghiệm 2026',
        'Võ phục và phụ kiện Jujitsu',
        'Vé vào sân',
        'Phát lại & highlight',
        'Từ Shop',
        'Tin tức',
      ]),
    );

    const imageSources = tree!.root
      .findAllByType(Image)
      .map(node => node.props.source);

    expect(imageSources).toEqual(
      expect.arrayContaining([
        require('../assets/image/banners/hero_shop_gi.jpg'),
        require('../assets/image/banners/hero_faceoff.jpg'),
      ]),
    );

    act(() => {
      tree!.unmount();
    });
  });
});
