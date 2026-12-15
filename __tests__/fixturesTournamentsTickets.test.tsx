/**
 * Proves the tournaments and tickets fixtures type-check and are consumed by real code.
 * Flow: fixtures (__tests__/__mocks__/data) -> real selectors, hooks, components and
 * screens -> assertions on new variants (boundary dates, session clocks, empty and
 * sold-out states, seeded wallet, purchase -> My Tickets).
 * Not here: assertions already covered by TournamentScreens / TicketScreens tests.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  MyTicketsScreen,
  TicketPurchaseScreen,
} from '@jujistu/features/tickets';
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
import { MOCK_PAYMENT_MS } from '../src/features/tickets/data/ticket-content';
import {
  buildPurchasedTicket,
  buildSeatRows,
  buildTicketCode,
  buildZoneAvailability,
  computePricing,
  formatVnd,
  priceFrom,
  qrCells,
} from '../src/features/tickets/data/ticket-selectors';
import {
  getPurchasedTicket,
  nextTicketSeed,
} from '../src/features/tickets/data/ticket-store';
import {
  useTicketPurchase,
  type IUseTicketPurchaseResult,
} from '../src/features/tickets/hooks/use-ticket-purchase';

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
import {
  PAYMENT_METHOD_FIXTURES,
  SEAT_LIMITS,
  SESSION_AVAILABLE,
  SESSION_FIXTURES,
  SESSION_GENERAL_ONLY,
  SESSION_LAST_VIP,
  SESSION_SOLD_OUT,
  SESSION_URGENT_BOUNDARY,
  TICKET_FIXTURES,
  TICKET_MAX_GENERAL,
  TICKET_MAX_SEATED,
  TICKET_SINGLE_SEAT,
  ZONE_FREE_GENERAL,
  ZONE_SEATED_SMALL,
  seedTicketStore,
} from './__mocks__/data/tickets';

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

function hasText(tree: ReactTestRenderer.ReactTestRenderer, text: string) {
  return tree.root.findAllByProps({ children: text }).length > 0;
}

beforeEach(() => {
  jest.useFakeTimers();
  seedTicketStore(null);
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

describe('ticket fixtures: selectors', () => {
  const byId = (session: (typeof SESSION_FIXTURES)[number]) =>
    Object.fromEntries(
      buildZoneAvailability(session, 'vip').map(item => [item.zone.id, item]),
    );

  it('labels sold-out, last-ticket and urgent boundary availability', () => {
    expect(
      buildZoneAvailability(SESSION_SOLD_OUT, 'vip').every(z => z.soldOut),
    ).toBe(true);
    expect(byId(SESSION_LAST_VIP).vip.stateLabel).toBe('CÒN 1');
    expect(byId(SESSION_GENERAL_ONLY).vip.soldOut).toBe(true);
    expect(byId(SESSION_GENERAL_ONLY).b.stateLabel).toBe('TỰ DO');
    expect(byId(SESSION_URGENT_BOUNDARY).b).toMatchObject({
      stateLabel: 'CÒN 4',
      urgent: true,
    });
    expect(byId(SESSION_URGENT_BOUNDARY).c.stateLabel).toBe('TỰ DO');
  });

  it('prices from the cheapest open zone', () => {
    expect(priceFrom(SESSION_AVAILABLE)).toBe(150_000);
    expect(priceFrom(SESSION_LAST_VIP)).toBe(450_000);
    expect(priceFrom(SESSION_GENERAL_ONLY)).toBe(150_000);
  });

  it('keeps a single-row seat map to its remaining seats', () => {
    const rows = buildSeatRows(
      0,
      SESSION_URGENT_BOUNDARY,
      ZONE_SEATED_SMALL,
      [],
    );
    expect(rows).toHaveLength(1);
    const free = [...rows[0].left, ...rows[0].right].filter(
      seat => seat.state === 'free',
    );
    expect(free).toHaveLength(SESSION_URGENT_BOUNDARY.remaining[0]);
  });

  it('prices a free zone at zero plus the service fee', () => {
    expect(computePricing(ZONE_FREE_GENERAL, 3)).toEqual({
      subtotal: 0,
      fee: 15_000,
      total: 15_000,
    });
    expect(formatVnd(0)).toBe('0₫');
  });

  it('builds tickets and codes from session fixtures', () => {
    const ticket = buildPurchasedTicket(
      SESSION_AVAILABLE,
      ZONE_FREE_GENERAL,
      [],
      SEAT_LIMITS.general,
      7,
    );
    expect(ticket.seats).toEqual(TICKET_MAX_GENERAL.seats);
    expect(ticket.code).toBe(buildTicketCode(SESSION_AVAILABLE, 7));
    expect(ticket.code).toBe('NAT-0110-0007');
  });

  it('renders a distinct QR grid per fixture ticket', () => {
    const grids = TICKET_FIXTURES.map(t => qrCells(t.seed).join());
    expect(new Set(grids).size).toBe(TICKET_FIXTURES.length);
  });
});

describe('ticket fixtures: purchase hook limits', () => {
  it('caps general admission quantity at the maximum with a notice', () => {
    const hook = renderHook(() => useTicketPurchase({ initialZone: 'c' }));
    for (let i = 0; i < SEAT_LIMITS.general + 2; i += 1) {
      act(() => hook.current.changeGeneralQuantity(1));
    }
    expect(hook.current.quantity).toBe(SEAT_LIMITS.general);
    expect(hook.current.notice).toBe(
      `Mỗi lần mua tối đa ${SEAT_LIMITS.general} vé tự do`,
    );
    for (let i = 0; i < SEAT_LIMITS.general + 2; i += 1) {
      act(() => hook.current.changeGeneralQuantity(-1));
    }
    expect(hook.current.quantity).toBe(1);
  });

  it('ignores a second payment tap while one is in flight', () => {
    const hook: { current: IUseTicketPurchaseResult } = renderHook(() =>
      useTicketPurchase({ initialZone: 'c' }),
    );
    act(() => hook.current.pay());
    act(() => hook.current.pay());
    expect(hook.current.paying).toBe(true);
    expect(hook.current.payLabel).toBe('Đang xử lý…');
    act(() => {
      jest.advanceTimersByTime(MOCK_PAYMENT_MS);
    });
    expect(hook.current.stage).toBe('done');
    expect(nextTicketSeed()).toBe(4217 + 101);
  });

  it('does not save a ticket when the screen unmounts mid-payment', () => {
    const hook = renderHook(() => useTicketPurchase({ initialZone: 'c' }));
    act(() => hook.current.pay());
    // Separate acts: effect cleanup (clearTimeout) only flushes when the unmount act ends.
    act(() => {
      mounted.splice(0).forEach(tree => tree.unmount());
    });
    act(() => {
      jest.advanceTimersByTime(MOCK_PAYMENT_MS * 2);
    });
    expect(getPurchasedTicket()).toBeNull();
  });
});

describe('ticket fixtures: wallet and pass', () => {
  it('shows the empty wallet then every seeded fixture ticket', () => {
    const empty = render(<MyTicketsScreen onBack={jest.fn()} />);
    expect(count(empty, 'my-tickets-empty')).toBeGreaterThan(0);
    expect(count(empty, 'ticket-pass')).toBe(0);

    TICKET_FIXTURES.forEach(ticket => {
      seedTicketStore(ticket);
      const tree = render(<MyTicketsScreen onBack={jest.fn()} />);
      expect(count(tree, 'ticket-pass')).toBeGreaterThan(0);
      expect(
        hasText(tree, `VÉ 01 / ${String(ticket.count).padStart(2, '0')}`),
      ).toBe(true);
    });
  });

  it('walks every QR of the largest booking and numbers the codes', () => {
    seedTicketStore(TICKET_MAX_GENERAL);
    const tree = render(<MyTicketsScreen onBack={jest.fn()} />);
    TICKET_MAX_GENERAL.seats.forEach((_, index) => {
      press(tree, `ticket-pass-seat-${index}`);
      expect(
        hasText(tree, `VÉ ${String(index + 1).padStart(2, '0')} / 06`),
      ).toBe(true);
    });
    expect(hasText(tree, `${TICKET_MAX_GENERAL.code}-6`)).toBe(true);
  });

  it('keeps a single-ticket pass on its only seat', () => {
    seedTicketStore(TICKET_SINGLE_SEAT);
    const tree = render(<MyTicketsScreen onBack={jest.fn()} />);
    expect(hasText(tree, 'VÉ 01 / 01')).toBe(true);
    expect(hasText(tree, `${TICKET_SINGLE_SEAT.code}-1`)).toBe(true);
  });

  it('replaces the stored ticket on a new save (store keeps one ticket)', () => {
    seedTicketStore(TICKET_SINGLE_SEAT);
    seedTicketStore(TICKET_MAX_SEATED);
    expect(getPurchasedTicket()).toBe(TICKET_MAX_SEATED);
  });
});

describe('ticket fixtures: purchase to My Tickets end to end', () => {
  it.each(PAYMENT_METHOD_FIXTURES)(
    'pays general admission with %s and finds it in My Tickets',
    method => {
      const tree = render(
        <TicketPurchaseScreen initialZone="c" onBack={jest.fn()} />,
      );
      expect(count(tree, 'ticket-general-quantity')).toBeGreaterThan(0);
      act(() => {
        tree.root
          .findAllByProps({ testID: 'ticket-general-quantity' })[0]
          .props.onIncrement();
      });

      const cta = tree.root.findAll(
        node =>
          typeof node.props.children === 'string' &&
          node.props.children.startsWith('Tiếp tục'),
      )[0];
      let pressable: ReactTestRenderer.ReactTestInstance | null = cta;
      while (pressable && typeof pressable.props.onPress !== 'function') {
        pressable = pressable.parent;
      }
      act(() => pressable?.props.onPress());
      expect(count(tree, 'ticket-confirm-sheet')).toBeGreaterThan(0);

      press(tree, `ticket-pay-${method}`);
      const pay = tree.root.findAll(
        node =>
          typeof node.props.children === 'string' &&
          node.props.children.startsWith('Thanh toán'),
      )[0];
      let payButton: ReactTestRenderer.ReactTestInstance | null = pay;
      while (payButton && typeof payButton.props.onPress !== 'function') {
        payButton = payButton.parent;
      }
      act(() => payButton?.props.onPress());
      act(() => {
        jest.advanceTimersByTime(MOCK_PAYMENT_MS);
      });

      // 3 general tickets (default 2 + 1) at 150.000₫ each.
      expect(getPurchasedTicket()).toMatchObject({
        count: 3,
        zoneName: 'Khán đài C',
        seats: ['Vé 1', 'Vé 2', 'Vé 3'],
      });

      const wallet = render(<MyTicketsScreen onBack={jest.fn()} />);
      expect(hasText(wallet, 'VÉ 01 / 03')).toBe(true);
    },
  );
});
