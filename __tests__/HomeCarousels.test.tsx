import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { HomeHeroCarousel } from '../src/features/home/components/HomeHeroCarousel';
import { HomeNewsSection } from '../src/features/home/components/HomeNewsSection';
import { HOME_FALLBACK_SLIDES } from '../src/features/home/data/home-content';
import { HOME_NEWS_POPULATED } from './__mocks__/data/home';

const SLIDES = [
  ...HOME_FALLBACK_SLIDES,
  { ...HOME_FALLBACK_SLIDES[0], id: 'third' },
];

describe('Home carousel behavior', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('auto-scrolls the hero through adjacent pages without wrapping', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(<HomeHeroCarousel slides={SLIDES} />);
    });

    const getCarousel = () =>
      tree.root
        .findAllByType(View)
        .find(
          node => node.props.accessibilityLabel === 'Banner sự kiện nổi bật',
        )!;

    expect(getCarousel().props.accessibilityValue.now).toBe(1);

    act(() => {
      jest.advanceTimersByTime(4_500);
    });

    expect(getCarousel().props.accessibilityValue.now).toBe(2);

    act(() => {
      jest.advanceTimersByTime(4_500);
    });

    expect(getCarousel().props.accessibilityValue.now).toBe(3);

    act(() => tree.unmount());
  });

  it('renders the redesigned news row without an automatic scroller', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <HomeNewsSection news={HOME_NEWS_POPULATED} />,
      );
    });

    const titles = tree.root
      .findAllByType(Text)
      .map(node => node.props.children);

    expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);
    expect(titles).toEqual(
      expect.arrayContaining(['Tin thử nghiệm đầy đủ', '01/01/2026']),
    );

    act(() => tree.unmount());
  });
});
