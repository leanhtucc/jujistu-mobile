/**
 * Proves the tournaments fixtures type-check and are consumed by real code.
 * Flow: fixtures (__tests__/__mocks__/data) -> real selectors, hooks, components and
 * screens -> assertions on new variants (boundary dates, session clocks, empty states).
 * Not here: assertions already covered by TournamentScreens tests.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TournamentDetailScreen } from '@jujistu/features/tournaments';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TOURNAMENTS } from '../src/features/tournaments/data/tournament-content';
import { tournamentKeys } from '../src/features/tournaments/hooks/use-tournaments';
import { TournamentListItem } from '../src/features/tournaments/components/TournamentListItem';
import { TournamentMedalTableTab } from '../src/features/tournaments/components/TournamentMedalTableTab';
import { TournamentResultsTab } from '../src/features/tournaments/components/TournamentResultsTab';
import { TournamentScheduleTab } from '../src/features/tournaments/components/TournamentScheduleTab';
import {
  formatDateRange,
  getMonthLabel,
  getStatusLabel,
  getTournamentStatus,
  buildSessionEntries,
  parseIsoDate,
} from '../src/features/tournaments/data/tournament-selectors';
import {
  useTournamentDetail,
  type IUseTournamentDetailOptions,
  type IUseTournamentDetailResult,
} from '../src/features/tournaments/hooks/use-tournament-detail';
import {
  useTournamentList,
  type IUseTournamentListResult,
} from '../src/features/tournaments/hooks/use-tournament-list';

import {
  FIXTURE_DATES,
  MEDAL_ROWS,
  MEDAL_ROWS_EMPTY,
  NO_TOURNAMENTS,
  RESULTS_EMPTY,
  RESULTS_POPULATED,
  SCHEDULE_DAYS,
  SESSION_CLOCKS,
  SESSION_PLAIN,
  SESSION_WITH_FACE_OFF,
  TOURNAMENT_ENDED_YESTERDAY,
  TOURNAMENT_ENDS_TODAY,
  TOURNAMENT_FAR_FUTURE,
  TOURNAMENT_FAR_PAST,
  TOURNAMENT_FIXTURES,
  TOURNAMENT_ONGOING,
  TOURNAMENT_SINGLE_DAY_TODAY,
  TOURNAMENT_STARTS_TODAY,
  TOURNAMENT_STARTS_TOMORROW,
  shiftIsoDate,
} from './__mocks__/data/tournaments';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const FIXED_NOW = new Date('2026-09-28T12:00:00+07:00').getTime();
let nowSpy: jest.SpyInstance;
beforeEach(() => {
  nowSpy = jest.spyOn(Date, 'now').mockReturnValue(FIXED_NOW);
});
afterAll(() => nowSpy.mockRestore());

/** Serves the static tournaments through the query cache so no request is made. */
function withTournaments(children: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(tournamentKeys.list, TOURNAMENTS);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        {withTournaments(element)}
      </SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}

/** Mounts a hook in a throwaway component and exposes its latest result. */
function renderHook<T>(useHook: () => T): { readonly current: T } {
  const box = {} as { current: T };
  function Probe() {
    box.current = useHook();
    return null;
  }
  act(() => {
    mounted.push(ReactTestRenderer.create(withTournaments(<Probe />)));
  });
  return box;
}

function count(tree: ReactTestRenderer.ReactTestRenderer, testID: string) {
  return tree.root.findAllByProps({ testID }).length;
}

function press(tree: ReactTestRenderer.ReactTestRenderer, testID: string) {
  act(() => {
    tree.root.findAllByProps({ testID })[0].props.onPress();
  });
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  jest.useRealTimers();
});

describe('tournament fixtures: status and date edges', () => {
  const at = (day: string) => parseIsoDate(day);

  it('classifies boundary days relative to the reference day', () => {
    const status = (t: (typeof TOURNAMENT_FIXTURES)[number]) =>
      getTournamentStatus(t, at(FIXTURE_DATES.today));

    expect(status(TOURNAMENT_STARTS_TODAY).status).toBe('live');
    expect(status(TOURNAMENT_ENDS_TODAY).status).toBe('live');
    expect(status(TOURNAMENT_SINGLE_DAY_TODAY).status).toBe('live');
    expect(status(TOURNAMENT_ONGOING).status).toBe('live');
    expect(status(TOURNAMENT_ENDED_YESTERDAY).status).toBe('done');
    expect(status(TOURNAMENT_FAR_PAST).status).toBe('done');
    expect(status(TOURNAMENT_STARTS_TOMORROW)).toEqual({
      status: 'upcoming',
      daysUntilStart: 1,
    });
    expect(status(TOURNAMENT_FAR_FUTURE)).toEqual({
      status: 'upcoming',
      daysUntilStart: 400,
    });
  });

  it('flips status when the reference day moves across a boundary', () => {
    expect(
      getTournamentStatus(TOURNAMENT_ENDS_TODAY, at(FIXTURE_DATES.dayAfter))
        .status,
    ).toBe('done');
    expect(
      getTournamentStatus(TOURNAMENT_STARTS_TODAY, at(FIXTURE_DATES.dayBefore)),
    ).toEqual({ status: 'upcoming', daysUntilStart: 1 });
    expect(
      getTournamentStatus(
        TOURNAMENT_FAR_FUTURE,
        at(TOURNAMENT_FAR_FUTURE.startDate),
      ).status,
    ).toBe('live');
    expect(
      getTournamentStatus(
        TOURNAMENT_FAR_PAST,
        at(TOURNAMENT_FAR_PAST.startDate),
      ).status,
    ).toBe('live');
  });

  it('labels every fixture status, month and date range', () => {
    expect(getStatusLabel('upcoming', 1)).toBe('CÒN 1 NGÀY');
    expect(getMonthLabel(TOURNAMENT_STARTS_TOMORROW)).toBe(
      `TH${shiftIsoDate(FIXTURE_DATES.today, 1).slice(5, 7)}`,
    );
    expect(formatDateRange(TOURNAMENT_SINGLE_DAY_TODAY)).toMatch(
      /^\d\d-\d\d\/\d\d\/\d{4}$/,
    );
  });

  it('keeps every fixture distinct and typed to a real level', () => {
    expect(new Set(TOURNAMENT_FIXTURES.map(t => t.id)).size).toBe(
      TOURNAMENT_FIXTURES.length,
    );
    expect(NO_TOURNAMENTS).toHaveLength(0);
  });
});

describe('tournament fixtures: session clocks', () => {
  const finalStatus = (clock: (typeof SESSION_CLOCKS)[string]) =>
    buildSessionEntries(4, clock).find(
      entry => entry.session.time === '20:00',
    )!;

  it('moves the 20:00 final through soon, now and done at the 30 minute edge', () => {
    expect(finalStatus(SESSION_CLOCKS.beforeStart)).toMatchObject({
      status: 'soon',
      statusLabel: 'CÒN 5 PHÚT',
    });
    expect(finalStatus(SESSION_CLOCKS.atStart).status).toBe('now');
    expect(finalStatus(SESSION_CLOCKS.lastMinute).status).toBe('now');
    expect(finalStatus(SESSION_CLOCKS.afterEnd).status).toBe('done');
  });

  it('shows the whole day ahead at midnight and finished when over', () => {
    expect(
      buildSessionEntries(4, SESSION_CLOCKS.midnight).every(
        entry => entry.status === 'soon',
      ),
    ).toBe(true);
    expect(
      buildSessionEntries(0, SESSION_CLOCKS.over).every(
        entry => entry.status === 'done',
      ),
    ).toBe(true);
  });
});

describe('tournament fixtures: hooks', () => {
  const list = (today: string): IUseTournamentListResult =>
    renderHook(() => useTournamentList({ today })).current;

  it('collapses the list to one section at the far past and far future', () => {
    expect(list(FIXTURE_DATES.farPast).sections.map(s => s.status)).toEqual([
      'upcoming',
    ]);
    expect(list(FIXTURE_DATES.farFuture).sections.map(s => s.status)).toEqual([
      'done',
    ]);
  });

  it('switches the live tournament at the national final boundary days', () => {
    const liveIds = (today: string) =>
      list(today)
        .sections.filter(s => s.status === 'live')
        .flatMap(s => s.items.map(i => i.tournament.id));

    expect(liveIds('2026-09-24')).toEqual(['nat26']);
    expect(liveIds('2026-09-30')).toEqual(['nat26']);
    expect(liveIds('2026-10-01')).toEqual(['asiad']);
  });

  const detail = (options: IUseTournamentDetailOptions) =>
    renderHook(() => useTournamentDetail(options));

  it('offers a reminder CTA before the tournament and a replay after it', () => {
    const before = detail({ tournamentId: 'nat26', today: '2026-09-23' });
    expect(before.current.status).toBe('upcoming');
    expect(before.current.todayIndex).toBeNull();
    expect(before.current.cta.kind).toBe('remind');
    act(() => before.current.toggleReminder());
    expect(before.current.cta.label).toBe('Đã bật nhắc lịch giải');

    const after = detail({ tournamentId: 'nat26', today: '2026-10-05' });
    expect(after.current.cta.kind).toBe('replay');
    expect(after.current.results.length).toBeGreaterThan(
      detail({ tournamentId: 'nat26', today: '2026-09-28' }).current.results
        .length,
    );
  });

  it('returns an empty view model for an unknown tournament and bad tab', () => {
    const missing = detail({
      tournamentId: 'nope',
      initialTab: 'Nhánh đấu',
    }).current as IUseTournamentDetailResult;
    expect(missing.tournament).toBeNull();
    expect(missing.infoRows).toEqual([]);
    expect(missing.dateRange).toBe('');
    expect(missing.activeTab).toBe('Lịch thi đấu');
  });
});

describe('tournament fixtures: components', () => {
  it('renders a list item for every fixture and reports its id', () => {
    const onPress = jest.fn();
    TOURNAMENT_FIXTURES.forEach(tournament => {
      const { status, daysUntilStart } = getTournamentStatus(
        tournament,
        parseIsoDate(FIXTURE_DATES.today),
      );
      const tree = render(
        <TournamentListItem
          entry={{
            tournament,
            status,
            statusLabel: getStatusLabel(status, daysUntilStart),
            monthLabel: getMonthLabel(tournament),
            year: tournament.startDate.slice(0, 4),
          }}
          onPress={onPress}
        />,
      );
      press(tree, `tournament-item-${tournament.id}`);
    });
    expect(onPress).toHaveBeenCalledTimes(TOURNAMENT_FIXTURES.length);
    expect(onPress).toHaveBeenLastCalledWith(
      TOURNAMENT_FIXTURES[TOURNAMENT_FIXTURES.length - 1].id,
    );
  });

  it('shows podium results, an athlete link and an empty division', () => {
    const onPressAthlete = jest.fn();
    const tree = render(
      <TournamentResultsTab
        onPressAthlete={onPressAthlete}
        results={RESULTS_POPULATED}
      />,
    );
    expect(count(tree, 'tournament-result-Fixture -60kg')).toBeGreaterThan(0);
    expect(
      count(tree, 'tournament-result-Fixture empty division'),
    ).toBeGreaterThan(0);
    const gold = tree.root.findAllByProps({
      accessibilityLabel: 'HCV Fixture Gold, Team A',
    })[0];
    act(() => gold.props.onPress());
    expect(onPressAthlete).toHaveBeenCalledWith('fixture-gold');
    // Medallists without a profile are not pressable.
    expect(
      tree.root.findAllByProps({
        accessibilityLabel: 'HCB Fixture Silver, Team B',
      })[0].props.disabled,
    ).toBe(true);

    const empty = render(<TournamentResultsTab results={RESULTS_EMPTY} />);
    expect(count(empty, 'tournament-results-tab')).toBeGreaterThan(0);
  });

  it('renders a medal table with ties and an empty table', () => {
    const tree = render(<TournamentMedalTableTab rows={MEDAL_ROWS} />);
    expect(count(tree, 'tournament-medal-row-1')).toBeGreaterThan(0);
    expect(count(tree, 'tournament-medal-row-3')).toBeGreaterThan(0);
    const empty = render(<TournamentMedalTableTab rows={MEDAL_ROWS_EMPTY} />);
    expect(count(empty, 'tournament-medal-row-1')).toBe(0);
  });

  it('renders a custom schedule and selects another day', () => {
    const onSelectDay = jest.fn();
    const tree = render(
      <TournamentScheduleTab
        activeDay={SCHEDULE_DAYS[0]}
        days={SCHEDULE_DAYS}
        onPressAthlete={jest.fn()}
        onSelectDay={onSelectDay}
        sessions={[
          { session: SESSION_PLAIN, status: 'done', statusLabel: 'ĐÃ XONG' },
          {
            session: SESSION_WITH_FACE_OFF,
            status: 'later',
            statusLabel: 'SẮP DIỄN RA',
          },
        ]}
        todayIndex={null}
      />,
    );
    expect(count(tree, 'tournament-session-08:00')).toBeGreaterThan(0);
    expect(count(tree, 'tournament-session-20:00')).toBeGreaterThan(0);
    press(tree, 'tournament-day-1');
    expect(onSelectDay).toHaveBeenCalledWith(1);
  });

  it('renders the detail screen of a finished tournament with the replay CTA', () => {
    const tree = render(
      <TournamentDetailScreen onBack={jest.fn()} tournamentId="clb" />,
    );
    expect(count(tree, 'tournament-cta')).toBeGreaterThan(0);
  });
});
