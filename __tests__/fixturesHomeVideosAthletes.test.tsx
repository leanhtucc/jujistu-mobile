/**
 * Exercises the home, videos and athletes fixtures against the real feature code.
 * Flow: fixture -> real component / hook / selector -> asserted output.
 * Proves each fixture type-checks (tsc) and is consumed by production code at least once.
 */
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GuestAccountHeader } from '../src/features/home/components/GuestAccountHeader';
import { HomeAthleteSpotlightCard } from '../src/features/home/components/HomeAthleteSpotlightCard';
import { HomeFeaturedVideoSection } from '../src/features/home/components/HomeFeaturedVideoSection';
import { HomeHeader } from '../src/features/home/components/HomeHeader';
import { HomeNewsSection } from '../src/features/home/components/HomeNewsSection';
import { HomeProductsSection } from '../src/features/home/components/HomeProductsSection';
import { HomeRecentRecapCard } from '../src/features/home/components/HomeRecentRecapCard';
import { VideoListItem } from '../src/features/videos/components/VideoListItem';
import { filterVideos } from '../src/features/videos/data/video-selectors';
import { AthleteCareerTimeline } from '../src/features/athletes/components/AthleteCareerTimeline';
import { AthleteListRow } from '../src/features/athletes/components/AthleteListRow';
import { AthleteProfileHero } from '../src/features/athletes/components/AthleteProfileHero';
import { AthleteRivalsList } from '../src/features/athletes/components/AthleteRivalsList';
import { AthleteStatsSection } from '../src/features/athletes/components/AthleteStatsSection';
import {
  filterAthletes,
  filterCareer,
} from '../src/features/athletes/data/athlete-selectors';
import { useAthleteList } from '../src/features/athletes/hooks/use-athlete-list';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOME_HEADER_SIGNED_IN,
  HOME_HEADER_SIGNED_IN_EMPTY,
  HOME_LONG_TITLE,
  HOME_NEWS_EMPTY,
  HOME_NEWS_POPULATED,
  HOME_PRODUCTS_EMPTY,
  HOME_PRODUCTS_POPULATED,
  HOME_RECAP_EMPTY,
  HOME_RECAP_POPULATED,
  HOME_SPOTLIGHT,
  HOME_SPOTLIGHT_LONG,
  HOME_STANDING_SINGLE,
  HOME_VIDEOS_EMPTY,
  HOME_VIDEOS_POPULATED,
} from './__mocks__/data/home';
import {
  VIDEO_LIST,
  VIDEO_LIST_EMPTY,
  VIDEO_LIST_SINGLE,
  VIDEO_LONG_TITLE,
  VIDEO_SEARCH_QUERIES,
  VIDEO_VOD,
} from './__mocks__/data/videos';
import {
  ATHLETE_LIST,
  ATHLETE_LIST_EMPTY,
  ATHLETE_LIST_SINGLE,
  ATHLETE_LONG_NAME,
  ATHLETE_NO_PROFILE,
  ATHLETE_SEARCH_QUERIES,
  ATHLETE_WITH_PROFILE,
  CAREER_EVENT_LIVE,
  CAREER_FULL,
  CAREER_MILESTONE_ONLY,
  PROFILE_FULL,
  PROFILE_SPARSE,
  RIVALS_EMPTY,
  RIVALS_LIST,
} from './__mocks__/data/athletes';

// The playback hook logs failures by design; silence it for the error-path test.
jest.mock('@jujistu/shared/logger/logger', () => ({
  createLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('../src/features/athletes/services/athlete-service', () => ({
  ...jest.requireActual('../src/features/athletes/services/athlete-service'),
  listAthletesApi: jest.fn().mockResolvedValue([]),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
});

function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}

/** Joined text content of every `Text` node, flattening array children. */
function texts(tree: ReactTestRenderer.ReactTestRenderer): string[] {
  return tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));
}

function has(tree: ReactTestRenderer.ReactTestRenderer, testID: string) {
  return tree.root.findAllByProps({ testID }).length > 0;
}

/** Mounts a hook and exposes its latest result. */
function renderHook<T>(useHook: () => T): { readonly current: () => T } {
  let latest!: T;
  function Probe() {
    latest = useHook();
    return null;
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Probe />
    </QueryClientProvider>,
  );
  return { current: () => latest };
}

describe('home fixtures', () => {
  it('renders signed-in headers for a rich and an empty account', () => {
    const rich = render(<HomeHeader {...HOME_HEADER_SIGNED_IN} />);
    expect(texts(rich)).toEqual(
      expect.arrayContaining(['Chào, Người Dùng Thử', 'THỨ SÁU · 01/01']),
    );
    expect(
      rich.root.findAllByProps({ accessibilityLabel: 'Số dư 1.234.567 xu' })
        .length,
    ).toBeGreaterThan(0);

    const empty = render(<HomeHeader {...HOME_HEADER_SIGNED_IN_EMPTY} />);
    expect(
      empty.root.findAllByProps({ accessibilityLabel: 'Số dư 0 xu' }).length,
    ).toBeGreaterThan(0);
  });

  it('shows the guest header with a working login action', () => {
    const onLogin = jest.fn();
    const tree = render(<GuestAccountHeader onLogin={onLogin} />);
    const button = tree.root.findAll(
      node => typeof node.props.onPress === 'function',
    )[0];
    act(() => button.props.onPress());
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it('renders news items, forwards presses, and an empty list', () => {
    const onPressItem = jest.fn();
    const tree = render(
      <HomeNewsSection news={HOME_NEWS_POPULATED} onPressItem={onPressItem} />,
    );
    const full = tree.root.findByProps({
      accessibilityLabel: 'KẾT QUẢ: Tin thử nghiệm đầy đủ',
    });
    act(() => full.props.onPress());
    expect(onPressItem).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'n-full' }),
    );
    expect(texts(tree)).toContain(HOME_LONG_TITLE);

    const empty = render(<HomeNewsSection news={HOME_NEWS_EMPTY} />);
    expect(texts(empty).filter(t => /\d{2}\/\d{2}\/\d{4}/.test(t))).toEqual([]);
  });

  it('renders featured videos with and without meta, and an empty row', () => {
    const tree = render(
      <HomeFeaturedVideoSection items={HOME_VIDEOS_POPULATED} />,
    );
    const all = texts(tree);
    expect(all).toEqual(
      expect.arrayContaining(['Đang phát', 'Trận chung kết thử nghiệm']),
    );
    expect(all).toContain(HOME_LONG_TITLE);

    const empty = render(
      <HomeFeaturedVideoSection items={HOME_VIDEOS_EMPTY} />,
    );
    expect(texts(empty)).not.toContain('Đang phát');
  });

  it('renders products with an optional tag, and an empty list', () => {
    const tree = render(
      <HomeProductsSection products={HOME_PRODUCTS_POPULATED} />,
    );
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Gi thử nghiệm', 'Đai trắng', HOME_LONG_TITLE]),
    );
    const empty = render(
      <HomeProductsSection products={HOME_PRODUCTS_EMPTY} />,
    );
    expect(texts(empty)).not.toContain('Gi thử nghiệm');
  });

  it('renders spotlight variants and forwards the journey press', () => {
    const onPressJourney = jest.fn();
    const tree = render(
      <HomeAthleteSpotlightCard
        onPressJourney={onPressJourney}
        spotlight={HOME_SPOTLIGHT_LONG}
      />,
    );
    expect(texts(tree)).toContain(HOME_SPOTLIGHT_LONG.name);
    const press = tree.root.findAll(
      node => typeof node.props.onPress === 'function',
    )[0];
    act(() => press.props.onPress());
    expect(onPressJourney).toHaveBeenCalledWith(HOME_SPOTLIGHT_LONG);

    expect(
      texts(render(<HomeAthleteSpotlightCard spotlight={HOME_SPOTLIGHT} />)),
    ).toContain(HOME_SPOTLIGHT.name);
  });

  it('renders recap with several teams, one team and no standings', () => {
    const full = texts(
      render(<HomeRecentRecapCard recap={HOME_RECAP_POPULATED} />),
    );
    expect(full).toEqual(
      expect.arrayContaining(['Đoàn Thử Nghiệm Một', HOME_LONG_TITLE]),
    );

    const single = texts(
      render(
        <HomeRecentRecapCard
          recap={{ ...HOME_RECAP_POPULATED, standings: HOME_STANDING_SINGLE }}
        />,
      ),
    );
    expect(single).toContain('CLB Thử Nghiệm');

    const empty = texts(
      render(<HomeRecentRecapCard recap={HOME_RECAP_EMPTY} />),
    );
    expect(empty).not.toContain('CLB Thử Nghiệm');
    expect(empty).toContain(HOME_RECAP_EMPTY.name);
  });
});

describe('video fixtures', () => {
  it('renders list items for short and long titles, and forwards presses', () => {
    const onPress = jest.fn();
    VIDEO_LIST.forEach(item => {
      const tree = render(<VideoListItem item={item} onPress={onPress} />);
      const button = tree.root.findByProps({
        accessibilityLabel: `Phát ${item.title}`,
      });
      act(() => button.props.onPress());
    });
    expect(onPress.mock.calls.map(([id]) => id)).toEqual(
      VIDEO_LIST.map(item => item.id),
    );
    expect(
      texts(
        render(
          <VideoListItem compact item={VIDEO_LONG_TITLE} onPress={onPress} />,
        ),
      ),
    ).toContain(VIDEO_LONG_TITLE.title);
  });

  it('exposes list shapes: many, one and none', () => {
    expect(VIDEO_LIST.length).toBeGreaterThan(1);
    expect(VIDEO_LIST_SINGLE).toEqual([VIDEO_VOD]);
    expect(VIDEO_LIST_EMPTY).toHaveLength(0);
  });

  it('searches the catalogue with padded upper-case, miss and blank queries', () => {
    const search = (query: string) => filterVideos(VIDEO_LIST, 'Tất cả', query);
    expect(search(VIDEO_SEARCH_QUERIES.paddedUpperCase)).toEqual([VIDEO_VOD]);
    expect(search(VIDEO_SEARCH_QUERIES.noHit)).toEqual([]);
    expect(search(VIDEO_SEARCH_QUERIES.blank)).toEqual(VIDEO_LIST);
  });
});

describe('athlete fixtures', () => {
  it('renders rows for every list variant', () => {
    const onPress = jest.fn();
    const tree = render(
      <>
        {ATHLETE_LIST.map(athlete => (
          <AthleteListRow
            athlete={athlete}
            key={athlete.id}
            onPress={onPress}
          />
        ))}
      </>,
    );
    ATHLETE_LIST.forEach(athlete =>
      expect(has(tree, `athlete-row-${athlete.id}`)).toBe(true),
    );
    expect(texts(tree)).toContain(ATHLETE_LONG_NAME.name);
    expect(ATHLETE_LIST_SINGLE).toHaveLength(1);
    expect(ATHLETE_LIST_EMPTY).toHaveLength(0);
  });

  it('searches the roster with diacritic-free, team, miss and blank queries', () => {
    const ids = (query: string) =>
      filterAthletes(ATHLETE_LIST, query, 'Tất cả').map(a => a.id);
    expect(ids(ATHLETE_SEARCH_QUERIES.withoutDiacritics)).toContain(
      'fx-ath-dd',
    );
    expect(ids(ATHLETE_SEARCH_QUERIES.byTeam).length).toBeGreaterThan(1);
    expect(ids(ATHLETE_SEARCH_QUERIES.noHit)).toEqual([]);
    expect(ids(ATHLETE_SEARCH_QUERIES.blank)).toEqual(ids(''));
    // A query that matches yet is excluded by the discipline filter.
    expect(
      filterAthletes(ATHLETE_LIST, 'thai nguyen', 'Duo').length,
    ).toBeLessThan(ids(ATHLETE_SEARCH_QUERIES.byTeam).length);
  });

  it('raises a notice for an athlete without a journey and opens one with it', () => {
    jest.useFakeTimers();
    try {
      const list = renderHook(() => useAthleteList()).current;
      const onOpen = jest.fn();

      act(() => list().openAthlete(ATHLETE_WITH_PROFILE, onOpen));
      expect(onOpen).toHaveBeenCalledWith(ATHLETE_WITH_PROFILE.id);
      expect(list().notice).toBeNull();

      act(() => list().openAthlete(ATHLETE_NO_PROFILE, onOpen));
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(list().notice).toBe(
        `Hồ sơ ${ATHLETE_NO_PROFILE.name} đang được cập nhật`,
      );

      act(() => {
        jest.runAllTimers();
      });
      expect(list().notice).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('renders the full profile: hero, stats, career and rivals', () => {
    const tree = render(
      <>
        <AthleteProfileHero
          athlete={ATHLETE_WITH_PROFILE}
          profile={PROFILE_FULL}
        />
        <AthleteStatsSection profile={PROFILE_FULL} />
        <AthleteCareerTimeline
          career={PROFILE_FULL.career}
          isExpanded={id => id === CAREER_EVENT_LIVE.id}
          onToggleEvent={jest.fn()}
        />
        <AthleteRivalsList rivals={RIVALS_LIST} />
      </>,
    );
    [
      'athlete-hero',
      'athlete-stats',
      'athlete-career',
      'athlete-rivals',
    ].forEach(id => expect(has(tree, id)).toBe(true));
    expect(has(tree, 'athlete-milestone-fx-ms')).toBe(true);
    expect(has(tree, 'athlete-event-fx-ev-live')).toBe(true);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Đối Thủ Một', 'Đối Thủ Hai']),
    );
  });

  it('renders a sparse profile without career, rivals or stats', () => {
    const tree = render(
      <>
        <AthleteProfileHero
          athlete={ATHLETE_NO_PROFILE}
          profile={PROFILE_SPARSE}
        />
        <AthleteStatsSection profile={PROFILE_SPARSE} />
        <AthleteCareerTimeline
          career={PROFILE_SPARSE.career}
          isExpanded={() => false}
          onToggleEvent={jest.fn()}
        />
        <AthleteRivalsList rivals={RIVALS_EMPTY} />
      </>,
    );
    expect(has(tree, 'athlete-hero')).toBe(true);
    expect(
      tree.root.findAllByProps({ testID: 'athlete-event-fx-ev-live' }),
    ).toHaveLength(0);
  });

  it('filters careers: medals, videos, milestones and empty years dropped', () => {
    const idsOf = (filter: Parameters<typeof filterCareer>[1]) =>
      filterCareer(CAREER_FULL, filter).flatMap(y => y.items.map(i => i.id));

    expect(idsOf('Tất cả')).toHaveLength(4);
    expect(idsOf('Huy chương')).toEqual(['fx-ev-medal']);
    expect(idsOf('Có video')).toEqual(['fx-ev-live', 'fx-ev-video']);
    expect(idsOf('Cột mốc')).toEqual(['fx-ms']);
    // Milestone-only year vanishes under event filters, and a sparse career stays empty.
    expect(filterCareer(CAREER_MILESTONE_ONLY, 'Huy chương')).toEqual([]);
    expect(filterCareer(PROFILE_SPARSE.career, 'Tất cả')).toEqual([]);
  });
});
