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
import { Image } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { AthleteListRow } from '../src/features/athletes/components/AthleteListRow';
import {
  disciplineFilters,
  filterAthletes,
  filterCareer,
  normalizeSearchText,
  pickSpotlight,
  putPhotosFirst,
} from '../src/features/athletes/data/athlete-selectors';
import * as athleteService from '../src/features/athletes/services/athlete-service';

const { parseAthleteProfile, parseAthleteSummary } = jest.requireActual<
  typeof athleteService
>('../src/features/athletes/services/athlete-service');

jest.mock('../src/features/athletes/services/athlete-service', () => ({
  ...jest.requireActual('../src/features/athletes/services/athlete-service'),
  listAthletesApi: jest.fn(),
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

beforeAll(() => {
  notifyManager.setScheduler(callback => callback());
});

beforeEach(() => {
  service.listAthletesApi.mockResolvedValue(LIST);
  service.getAthleteProfileApi.mockResolvedValue(
    parseAthleteProfile(PROFILE_WIRE),
  );
});

afterEach(() => {
  act(() => tree?.unmount());
  jest.clearAllMocks();
});

describe('athlete mapping and selectors', () => {
  it('normalizes Vietnamese text for search', () => {
    expect(normalizeSearchText('  Trần Đức ANH ')).toBe('tran duc anh');
  });

  it('searches without diacritics and filters by derived discipline labels', () => {
    expect(filterAthletes(LIST, 'duc anh', 'Tất cả').map(a => a.id)).toEqual([
      '7',
    ]);
    expect(disciplineFilters(LIST)).toEqual(['Tất cả', 'Fighting', 'Ne Waza']);
    expect(filterAthletes(LIST, '', 'Fighting').map(a => a.name)).toEqual([
      'Ngô Hoàng Nam',
    ]);
    expect(pickSpotlight(LIST)?.id).toBe('7');
  });

  it('puts athletes with a photo first and keeps the order inside each group', () => {
    const [first, second] = LIST;
    const list = [
      { ...first, id: 'a' },
      { ...second, id: 'b', avatarUrl: 'https://example.test/b.jpg' },
      { ...first, id: 'c' },
      { ...second, id: 'd', avatarUrl: 'https://example.test/d.jpg' },
    ];
    expect(putPhotosFirst(list).map(a => a.id)).toEqual(['b', 'd', 'a', 'c']);
    expect(putPhotosFirst([])).toEqual([]);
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
    service.listAthletesApi.mockResolvedValue([
      LIST[0],
      { ...LIST[1], avatarUrl: photo },
    ]);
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

  it('lists athletes with a photo before the others', async () => {
    service.listAthletesApi.mockResolvedValue([
      LIST[0],
      { ...LIST[1], avatarUrl: 'https://example.test/nam.jpg' },
    ]);
    await render(<AthleteListScreen />);
    expect(
      tree.root.findAllByType(AthleteListRow).map(row => row.props.athlete.id),
    ).toEqual(['8', '7']);
  });

  it('draws only the first rows of a long list', async () => {
    service.listAthletesApi.mockResolvedValue(
      Array.from({ length: 60 }, (_, index) => ({
        ...LIST[0],
        id: `long-${index}`,
      })),
    );
    await render(<AthleteListScreen />);
    expect(has('athlete-row-long-0')).toBe(true);
    expect(has('athlete-row-long-59')).toBe(false);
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

  it('filters by discipline and shows the empty state on a miss', async () => {
    await render(<AthleteListScreen />);
    act(() => {
      tree.root
        .findByProps({ testID: 'athlete-discipline-Fighting' })
        .props.onPress();
    });
    expect(has('athlete-row-8')).toBe(true);
    expect(has('athlete-row-7')).toBe(false);
    act(() => {
      tree.root
        .findByProps({ accessibilityLabel: 'Tìm vận động viên hoặc đoàn' })
        .props.onChangeText('zzz');
    });
    expect(has('athlete-empty')).toBe(true);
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
