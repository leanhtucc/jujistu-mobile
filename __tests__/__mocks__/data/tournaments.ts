/**
 * Tournaments test fixtures.
 * Flow: list (status sections, level filter) -> detail (schedule, results, medal
 * table tabs, CTA). Fixtures are small and deterministic: every date is derived from
 * TOURNAMENT_MOCK_TODAY so boundary days never drift.
 * The real types have no "cancelled", "sold out" or "free/paid" notion, so those
 * variants are not modelled here (see the report of the fixtures test).
 * Not here: ticketing (see tickets.ts) or any network mocking.
 */
import { TOURNAMENT_MOCK_TODAY } from '../../../src/features/tournaments/data/tournament-content';
import type {
  IDivisionResult,
  IMedalTableRow,
  ITournament,
  ITournamentDay,
  TTournamentLevel,
  ITournamentSession,
} from '../../../src/features/tournaments/types/tournament.types';
import type { ISessionClock } from '../../../src/features/tournaments/data/tournament-selectors';

/** Shifts an ISO `YYYY-MM-DD` date by whole days (UTC maths, so DST cannot interfere). */
export function shiftIsoDate(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

/** The reference "today" the fixtures are relative to. */
export const FIXTURE_TODAY = TOURNAMENT_MOCK_TODAY;

/** Builds a tournament with sane defaults; only the varying fields are passed. */
function makeTournament(
  id: string,
  level: TTournamentLevel,
  startOffset: number,
  endOffset: number,
  extra: Partial<ITournament> = {},
): ITournament {
  const startDate = shiftIsoDate(FIXTURE_TODAY, startOffset);
  const endDate = shiftIsoDate(FIXTURE_TODAY, endOffset);
  return {
    id,
    level,
    name: `Fixture ${id} championship`,
    shortName: `Fixture ${id}`,
    place: 'Fixture Arena',
    startDate,
    endDate,
    dayRange: `${startDate.slice(8)}-${endDate.slice(8)}`,
    disciplines: ['Fighting'],
    organizer: 'Fixture Federation',
    hasFullDetail: false,
    ...extra,
  };
}

/** Starts exactly today (first-day boundary) -> live. */
export const TOURNAMENT_STARTS_TODAY = makeTournament(
  'starts-today',
  'CLB',
  0,
  2,
);

/** Ends exactly today (last-day boundary) -> still live. */
export const TOURNAMENT_ENDS_TODAY = makeTournament(
  'ends-today',
  'Mở rộng',
  -2,
  0,
);

/** Single-day event held today -> live, start equals end. */
export const TOURNAMENT_SINGLE_DAY_TODAY = makeTournament(
  'single-today',
  'Trẻ',
  0,
  0,
);

/** Started yesterday and ends tomorrow -> live mid-event. */
export const TOURNAMENT_ONGOING = makeTournament('ongoing', 'Quốc gia', -1, 1, {
  hasFullDetail: true,
  stats: [{ value: '8', label: 'đoàn' }],
});

/** Starts tomorrow -> upcoming, 1 day left (singular edge). */
export const TOURNAMENT_STARTS_TOMORROW = makeTournament(
  'starts-tomorrow',
  'Quốc tế',
  1,
  3,
);

/** Ended yesterday -> done (just past the boundary). */
export const TOURNAMENT_ENDED_YESTERDAY = makeTournament(
  'ended-yesterday',
  'CLB',
  -3,
  -1,
);

/** Starts in 400 days -> upcoming, far future, no optional data. */
export const TOURNAMENT_FAR_FUTURE = makeTournament(
  'far-future',
  'Quốc tế',
  400,
  402,
  {
    disciplines: [],
  },
);

/** Finished a year ago -> done, far past. */
export const TOURNAMENT_FAR_PAST = makeTournament(
  'far-past',
  'Mở rộng',
  -400,
  -398,
);

/** Finished tournament with a full detail view and a stats strip. */
export const TOURNAMENT_FINISHED_FULL = makeTournament(
  'finished-full',
  'Quốc gia',
  -10,
  -8,
  {
    hasFullDetail: true,
    stats: [
      { value: '12', label: 'đoàn' },
      { value: '200', label: 'VĐV' },
    ],
  },
);

/** One tournament per status and level, in no particular order, for list tests. */
export const TOURNAMENT_FIXTURES: readonly ITournament[] = [
  TOURNAMENT_FAR_PAST,
  TOURNAMENT_STARTS_TOMORROW,
  TOURNAMENT_ONGOING,
  TOURNAMENT_ENDED_YESTERDAY,
  TOURNAMENT_STARTS_TODAY,
  TOURNAMENT_FAR_FUTURE,
  TOURNAMENT_SINGLE_DAY_TODAY,
  TOURNAMENT_ENDS_TODAY,
  TOURNAMENT_FINISHED_FULL,
];

/** Empty list: a level filter that matches nothing. */
export const NO_TOURNAMENTS: readonly ITournament[] = [];

/** Reference dates around the mock day. */
export const FIXTURE_DATES = {
  today: FIXTURE_TODAY,
  dayBefore: shiftIsoDate(FIXTURE_TODAY, -1),
  dayAfter: shiftIsoDate(FIXTURE_TODAY, 1),
  farPast: shiftIsoDate(FIXTURE_TODAY, -365),
  farFuture: shiftIsoDate(FIXTURE_TODAY, 365),
} as const;

/** Session clocks: before, at, inside, and after the 30-minute session window. */
export const SESSION_CLOCKS: Readonly<Record<string, ISessionClock>> = {
  /** Day 5 of the national event, 5 minutes before the 20:00 final. */
  beforeStart: { todayIndex: 4, nowMinutes: 19 * 60 + 55 },
  /** Exactly the start minute of the 20:00 final. */
  atStart: { todayIndex: 4, nowMinutes: 20 * 60 },
  /** Last minute of the 30-minute window. */
  lastMinute: { todayIndex: 4, nowMinutes: 20 * 60 + 29 },
  /** First minute after the window. */
  afterEnd: { todayIndex: 4, nowMinutes: 20 * 60 + 30 },
  /** Midnight: everything today is still ahead. */
  midnight: { todayIndex: 4, nowMinutes: 0 },
  /** Tournament over. */
  over: { todayIndex: null, nowMinutes: 23 * 60 },
};

/** A tiny two-day schedule with one face-off, for components that take explicit props. */
export const SCHEDULE_DAYS: readonly ITournamentDay[] = [
  { index: 0, dateLabel: 'T2 · 01/01', focus: 'Khai mạc' },
  { index: 1, dateLabel: 'T3 · 02/01', focus: 'Chung kết' },
];

/** Sessions with and without the face-off flag. */
export const SESSION_WITH_FACE_OFF: ITournamentSession = {
  time: '20:00',
  kind: 'CHUNG KẾT',
  title: 'Fixture final',
  mats: 'THẢM 1',
  isFaceOff: true,
};
export const SESSION_PLAIN: ITournamentSession = {
  time: '08:00',
  kind: 'VÒNG LOẠI',
  title: 'Fixture heats',
  mats: 'THẢM 1–2',
};

/** Division with all three medals; the gold medallist has an athlete profile. */
export const RESULT_FULL_PODIUM: IDivisionResult = {
  division: 'Fixture -60kg',
  finalSummary: 'Final: A beat B on points',
  medals: [
    {
      medal: 'HCV',
      name: 'Fixture Gold',
      team: 'Team A',
      athleteId: 'fixture-gold',
    },
    { medal: 'HCB', name: 'Fixture Silver', team: 'Team B' },
    { medal: 'HCĐ', name: 'Fixture Bronze', team: 'Team C' },
  ],
};

/** Division where nobody entered: no medals at all. */
export const RESULT_NO_MEDALS: IDivisionResult = {
  division: 'Fixture empty division',
  finalSummary: 'No entries',
  medals: [],
};

/** Results lists: populated and empty. */
export const RESULTS_POPULATED: readonly IDivisionResult[] = [
  RESULT_FULL_PODIUM,
  RESULT_NO_MEDALS,
];
export const RESULTS_EMPTY: readonly IDivisionResult[] = [];

/** Medal table: a tie on gold broken by silver, plus a team with zero medals. */
export const MEDAL_ROWS: readonly IMedalTableRow[] = [
  { rank: 1, team: 'Team A', gold: 3, silver: 1, bronze: 0, total: 4 },
  { rank: 2, team: 'Team B', gold: 3, silver: 0, bronze: 2, total: 5 },
  { rank: 3, team: 'Team C', gold: 0, silver: 0, bronze: 0, total: 0 },
];
export const MEDAL_ROWS_EMPTY: readonly IMedalTableRow[] = [];
