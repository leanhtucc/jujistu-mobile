/**
 * Athletes screens against a mocked athlete service fed with the competition wire format.
 * Flow: AthleteListScreen / AthleteJourneyScreen -> hooks -> athlete-service (mocked here).
 */
import {
  AthleteJourneyScreen,
  AthleteListScreen,
} from '@jujistu/features/athletes';
import { NotFoundError } from '@jujistu/shared/services/api';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { FlatList, Image } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  filterCareer,
  mergeAthletePages,
  nextAthletePage,
} from '../src/features/athletes/data/athlete-selectors';
import * as athleteService from '../src/features/athletes/services/athlete-service';
import type {
  IAthletePage,
  IAthleteSummary,
} from '../src/features/athletes/types/athlete.types';

const { parseAthleteProfile, parseAthleteSummary } = jest.requireActual<
  typeof athleteService
>('../src/features/athletes/services/athlete-service');

jest.mock('../src/features/athletes/services/athlete-service', () => ({
  ...jest.requireActual('../src/features/athletes/services/athlete-service'),
  listAthletesApi: jest.fn(),
  listAthleteDisciplinesApi: jest.fn(),
  getSpotlightAthleteApi: jest.fn(),
  getAthleteProfileApi: jest.fn(),
}));

const service = athleteService as jest.Mocked<typeof athleteService>;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const LIST = [
  {
    id: 7,
    full_name: 'Trần Đức Anh',
    club_name: 'CLB Sen Trắng',
    avatar_url: null,
    division: 'Nam 69 kg',
    disciplines: ['NE_WAZA'],
    gold_medals: 2,
    has_profile: true,
  },
  {
    id: 8,
    full_name: 'Ngô Hoàng Nam',
    club_name: 'Đoàn Thái Nguyên',
    avatar_url: null,
    division: 'Nam 62 kg',
    disciplines: ['FIGHTING'],
    gold_medals: 0,
    has_profile: false,
  },
].map(parseAthleteSummary);

/** A one-page answer holding `items`; pass `total` to say more pages exist. */
const pageOf = (
  items: readonly IAthleteSummary[],
  page = 1,
  total = items.length,
): IAthletePage => ({ items, page, limit: 20, total });

/** `count` athletes numbered from `from`, to fill whole pages. */
const crowd = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => ({
    ...LIST[0],
    id: `n${from + index}`,
  }));

const PROFILE_WIRE = {
  id: 7,
  full_name: 'Trần Đức Anh',
  club_name: 'CLB Sen Trắng',
  avatar_url: null,
  age: 23,
  first_year: 2024,
  last_year: 2026,
  stats: { matches: 5, wins: 4, losses: 1, submission_wins: 2 },
  medals: { gold: 2, silver: 0, bronze: 1 },
  career: [
    {
      event_id: 3,
      event_name: 'Giải Vô địch 2026',
      event_date: '2026-11-20',
      category_name: 'Nam 69 kg',
      discipline_code: 'NE_WAZA',
      medal: 'GOLD',
      wins: 3,
      losses: 0,
      is_live: false,
      has_video: true,
      matches: [
        {
          id: 1,
          round: 'Chung kết',
          opponent_name: 'Đặng Minh Khoa',
          opponent_club: 'CLB A',
          status: 'FINISHED',
          won: true,
          result_type: 'SUBMISSION',
        },
      ],
    },
    {
      event_id: 2,
      event_name: 'Giải trẻ 2024',
      event_date: '2024-05-01',
      category_name: 'Nam 66 kg',
      discipline_code: 'NE_WAZA',
      medal: null,
      wins: 1,
      losses: 1,
      is_live: false,
      has_video: false,
      matches: [],
    },
  ],
  rivals: [
    {
      athlete_id: 9,
      full_name: 'Đặng Minh Khoa',
      club_name: 'CLB A',
      matches: 3,
      wins: 1,
    },
  ],
};

let tree: ReactTestRenderer.ReactTestRenderer;

async function render(element: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await Promise.resolve();
  });
}

const has = (testID: string) => tree.root.findAllByProps({ testID }).length > 0;

/** The paging requests sent so far, without the abort signal. */
const requests = () =>
  service.listAthletesApi.mock.calls.map(([request]) => request);

const listProps = () => tree.root.findByType(FlatList<IAthleteSummary>).props;

const scrollToEnd = () =>
  act(async () => {
    listProps().onEndReached?.({ distanceFromEnd: 0 });
  });

/** Longer than the 300 ms the search box waits after the last key. */
const waitForSearch = () =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(() => resolve(), 350));
  });

beforeAll(() => {
  notifyManager.setScheduler(callback => callback());
});

beforeEach(() => {
  service.listAthletesApi.mockResolvedValue(pageOf(LIST));
  service.listAthleteDisciplinesApi.mockResolvedValue([
    { code: 'FIGHTING', label: 'Fighting' },
    { code: 'JJ_GI', label: 'Jiu-Jitsu Gi' },
  ]);
  service.getSpotlightAthleteApi.mockResolvedValue(LIST[0]);
  service.getAthleteProfileApi.mockResolvedValue(
    parseAthleteProfile(PROFILE_WIRE),
  );
});

afterEach(() => {
  act(() => tree?.unmount());
  jest.clearAllMocks();
});

describe('athlete mapping and selectors', () => {
  it('asks for the next page until every athlete is loaded', () => {
    expect(nextAthletePage(pageOf(LIST, 1, 41))).toBe(2);
    expect(nextAthletePage(pageOf(LIST, 2, 41))).toBe(3);
    expect(nextAthletePage(pageOf(LIST, 3, 41))).toBeUndefined();
    expect(nextAthletePage(pageOf(LIST, 2, 40))).toBeUndefined();
    expect(nextAthletePage(pageOf([], 1, 0))).toBeUndefined();
  });

  it('joins pages in order and keeps an athlete who moved between pages once', () => {
    const [a, b, c] = crowd(1, 3);
    expect(
      mergeAthletePages([pageOf([a, b]), pageOf([b, c], 2)]).map(x => x.id),
    ).toEqual(['n1', 'n2', 'n3']);
    expect(mergeAthletePages([])).toEqual([]);
  });

  it('maps the profile without belt or photo and groups the career by year', () => {
    const { profile } = parseAthleteProfile(PROFILE_WIRE);
    expect(profile.belt).toBeUndefined();
    expect(profile.photo).toBeUndefined();
    expect(profile.yearsRange).toBe('2024 – 2026');
    expect(profile.subtitle).toBe('CLB Sen Trắng · 23 tuổi');
    expect(profile.career.map(year => year.year)).toEqual(['2026', '2024']);
    const first = profile.career[0].items[0];
    expect(first.kind === 'event' && first.outcome).toBe('HCV');
    expect(profile.rivals[0]).toMatchObject({
      record: '1 – 2',
      trailing: true,
    });
    expect(
      filterCareer(profile.career, 'Huy chương').flatMap(y => y.items),
    ).toHaveLength(1);
  });
});

describe('AthleteListScreen', () => {
  it('shows the photo of an athlete who has one and initials for the others', async () => {
    const photo = 'https://example.test/an.jpg';
    service.listAthletesApi.mockResolvedValue(
      pageOf([LIST[0], { ...LIST[1], avatarUrl: photo }]),
    );
    await render(<AthleteListScreen />);
    const photosIn = (id: string) =>
      tree.root
        .findByProps({ testID: `athlete-row-${id}` })
        .findAllByType(Image)
        .map(image => image.props.source.uri);
    expect(photosIn('8')).toEqual([photo]);
    expect(photosIn('7')).toEqual([]);
  });

  it('shows the spotlight and opens an athlete with a profile', async () => {
    const onSelect = jest.fn();
    await render(<AthleteListScreen onSelectAthlete={onSelect} />);
    expect(has('athlete-spotlight')).toBe(true);
    act(() => {
      tree.root.findByProps({ testID: 'athlete-row-7' }).props.onPress();
    });
    expect(onSelect).toHaveBeenCalledWith('7');
  });

  it('loads 20 athletes first and the next page near the end of the list', async () => {
    service.listAthletesApi.mockImplementation(async ({ page }) =>
      page === 1 ? pageOf(crowd(1, 20), 1, 25) : pageOf(crowd(21, 5), page, 25),
    );
    await render(<AthleteListScreen />);
    expect(requests()).toEqual([{ page: 1, search: '', discipline: '' }]);
    expect(listProps().data).toHaveLength(20);

    await scrollToEnd();
    expect(requests()).toHaveLength(2);
    expect(requests()[1]).toEqual({ page: 2, search: '', discipline: '' });
    expect(listProps().data).toHaveLength(25);

    // Everyone is loaded: scrolling again asks for nothing.
    await scrollToEnd();
    expect(requests()).toHaveLength(2);
  });

  it('keeps the loaded rows when the next page fails and retries that page only', async () => {
    let isOnline = false;
    service.listAthletesApi.mockImplementation(async ({ page }) => {
      if (page === 1) {
        return pageOf(crowd(1, 20), 1, 25);
      }
      if (!isOnline) {
        throw new Error('offline');
      }
      return pageOf(crowd(21, 5), page, 25);
    });
    await render(<AthleteListScreen />);
    await scrollToEnd();
    expect(has('athlete-error')).toBe(true);
    expect(listProps().data).toHaveLength(20);

    // Scrolling must not hammer a server that just failed.
    await scrollToEnd();
    expect(requests()).toHaveLength(2);

    isOnline = true;
    await act(async () => {
      tree.root.findByProps({ label: 'Thử lại' }).props.onPress();
    });
    expect(requests().map(request => request.page)).toEqual([1, 2, 2]);
    expect(listProps().data).toHaveLength(25);
    expect(has('athlete-error')).toBe(false);
  });

  it('searches on the server once the typing stops', async () => {
    await render(<AthleteListScreen />);
    const type = (value: string) =>
      act(() => {
        tree.root
          .findByProps({ accessibilityLabel: 'Tìm vận động viên hoặc đoàn' })
          .props.onChangeText(value);
      });
    type('duc');
    type('duc anh ');
    expect(has('athlete-spotlight')).toBe(false);
    await waitForSearch();
    expect(requests().slice(1)).toEqual([
      { page: 1, search: 'duc anh', discipline: '' },
    ]);
  });

  it('raises a notice instead of navigating for athletes without a profile', async () => {
    const onSelect = jest.fn();
    await render(<AthleteListScreen onSelectAthlete={onSelect} />);
    act(() => {
      tree.root.findByProps({ testID: 'athlete-row-8' }).props.onPress();
    });
    expect(onSelect).not.toHaveBeenCalled();
    expect(has('athlete-notice')).toBe(true);
  });

  it('filters by discipline on the server and shows the empty state on a miss', async () => {
    service.listAthletesApi.mockImplementation(async ({ discipline }) =>
      pageOf(discipline ? [] : LIST),
    );
    await render(<AthleteListScreen />);
    expect(has('athlete-discipline-Tất cả')).toBe(true);
    await act(async () => {
      tree.root
        .findByProps({ testID: 'athlete-discipline-Fighting' })
        .props.onPress();
    });
    expect(requests()[1]).toEqual({
      page: 1,
      search: '',
      discipline: 'FIGHTING',
    });
    expect(has('athlete-empty')).toBe(true);
    expect(has('athlete-spotlight')).toBe(false);
  });

  it('still lists athletes when the filters and the spotlight fail', async () => {
    service.listAthleteDisciplinesApi.mockRejectedValue(new Error('offline'));
    service.getSpotlightAthleteApi.mockRejectedValue(new Error('offline'));
    await render(<AthleteListScreen />);
    expect(has('athlete-row-7')).toBe(true);
    expect(has('athlete-discipline-Tất cả')).toBe(true);
    expect(has('athlete-spotlight')).toBe(false);
    expect(has('athlete-error')).toBe(false);
  });

  it('offers a retry when the list fails to load', async () => {
    service.listAthletesApi.mockRejectedValue(new Error('offline'));
    await render(<AthleteListScreen />);
    expect(has('athlete-error')).toBe(true);
  });
});

describe('AthleteJourneyScreen', () => {
  it('renders the hero, stats, career and rivals', async () => {
    await render(<AthleteJourneyScreen athleteId="7" onBack={jest.fn()} />);
    expect(service.getAthleteProfileApi).toHaveBeenCalledWith(
      '7',
      expect.anything(),
    );
    [
      'athlete-hero',
      'athlete-stats',
      'athlete-career',
      'athlete-rivals',
    ].forEach(id => expect(has(id)).toBe(true));
    // No milestones from the API, so no milestone filter.
    expect(has('athlete-filter-Cột mốc')).toBe(false);
  });

  it('starts with the newest event expanded and toggles it', async () => {
    await render(<AthleteJourneyScreen athleteId="7" onBack={jest.fn()} />);
    const id = 'athlete-event-toggle-3:Nam 69 kg';
    const expanded = () =>
      tree.root.findByProps({ testID: id }).props.accessibilityState.expanded;
    expect(expanded()).toBe(true);
    act(() => tree.root.findByProps({ testID: id }).props.onPress());
    expect(expanded()).toBe(false);
  });

  it('shows a not-found state for an unknown athlete', async () => {
    service.getAthleteProfileApi.mockRejectedValue(new NotFoundError('nope'));
    await render(<AthleteJourneyScreen athleteId="404" onBack={jest.fn()} />);
    expect(has('athlete-not-found')).toBe(true);
    expect(has('athlete-hero')).toBe(false);
  });

  it('offers a retry when the profile fails to load', async () => {
    service.getAthleteProfileApi.mockRejectedValue(new Error('offline'));
    // The profile hook retries twice (1 s, 2 s) before giving up.
    jest.useFakeTimers();
    try {
      await render(<AthleteJourneyScreen athleteId="7" onBack={jest.fn()} />);
      for (let i = 0; i < 3; i++) {
        await act(async () => {
          jest.advanceTimersByTime(2000);
          await Promise.resolve();
        });
      }
      expect(has('athlete-error')).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });
});
