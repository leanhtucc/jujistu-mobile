import React from 'react';
import { Animated, Image, ScrollView, Text, View } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { HomeHeroCarousel } from '../src/features/home/components/HomeHeroCarousel';
import { HomeNewsSection } from '../src/features/home/components/HomeNewsSection';
import { HOME_FALLBACK_SLIDES } from '../src/features/home/data/home-content';
import { ScreenActiveProvider } from '../src/shared/hooks/use-screen-active';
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

  it('reports the initial image only when the first slide settles', () => {
    const onSettled = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <HomeHeroCarousel onInitialImageSettled={onSettled} slides={SLIDES} />,
      );
    });
    const images = tree.root.findAllByType(Image);

    act(() => images[1].props.onLoad?.());
    expect(onSettled).not.toHaveBeenCalled();
    act(() => images[0].props.onError());
    expect(onSettled).toHaveBeenCalledTimes(1);

    act(() => tree.unmount());
  });

  it('stays still and hides the progress bar with a single banner', () => {
    const scrollTo = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <HomeHeroCarousel slides={SLIDES.slice(0, 1)} />,
      );
    });
    tree.root.findByType(ScrollView).instance.scrollTo = scrollTo;

    act(() => {
      jest.advanceTimersByTime(9_000);
    });

    expect(scrollTo).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
    expect(tree.root.findAllByType(Animated.View)).toHaveLength(0);

    act(() => tree.unmount());
  });

  it('stops while Home is covered and continues when it is shown again', () => {
    const element = (active: boolean) => (
      <ScreenActiveProvider value={active}>
        <HomeHeroCarousel slides={SLIDES} />
      </ScreenActiveProvider>
    );
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(element(true));
    });
    const currentSlide = () =>
      tree.root
        .findAllByType(View)
        .find(
          node => node.props.accessibilityLabel === 'Banner sự kiện nổi bật',
        )!.props.accessibilityValue.now;

    act(() => {
      jest.advanceTimersByTime(4_500);
    });
    expect(currentSlide()).toBe(2);

    act(() => tree.update(element(false)));
    act(() => {
      jest.advanceTimersByTime(20_000);
    });
    expect(currentSlide()).toBe(2);

    act(() => tree.update(element(true)));
    act(() => {
      jest.advanceTimersByTime(4_500);
    });
    expect(currentSlide()).toBe(3);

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
