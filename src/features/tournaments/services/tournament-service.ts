/**
 * Tournaments feature, service layer: competition `/public/events` (no sign-in).
 * Flow: useTournaments -> this file -> apiRequest. Maps the snake_case wire format to
 * `Tournament`. The API has no level, end date, disciplines or organiser, so those stay empty.
 */
import { apiRequest, TOURNAMENT_API_PATHS } from '@jujistu/shared/services/api';

import type {
  SessionStatus,
  Tournament,
  TournamentLevel,
  TournamentSchedule,
  TournamentSessionEntry,
  TournamentStatus,
} from '../types/tournament.types';

type Wire = Record<string, unknown>;

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

const STATUS: Record<string, TournamentStatus> = {
  UPCOMING: 'upcoming',
  LIVE: 'live',
  ENDED: 'done',
};

// shortcut: the level is guessed from the event name because the API has no field for it; drop when it does.
const LEVEL_KEYWORDS: readonly (readonly [RegExp, TournamentLevel])[] = [
  [/quốc gia/i, 'Quốc gia'],
  [/quốc tế|asiad/i, 'Quốc tế'],
  [/mở rộng/i, 'Mở rộng'],
  [/clb|câu lạc bộ/i, 'CLB'],
  [/trẻ/i, 'Trẻ'],
];

/** Vietnam calendar date `YYYY-MM-DD` of an ISO instant (the app and the events are in UTC+7). */
function vnDate(iso: string): string {
  const ms = Date.parse(iso);
  return new Date((Number.isFinite(ms) ? ms : 0) + 7 * 3_600_000)
    .toISOString()
    .slice(0, 10);
}

/** Maps one item of `GET /public/events` to a tournament without schedule or results. */
export function parseTournament(value: unknown): Tournament {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Malformed tournament: expected an object.');
  }
  const data = value as Wire;
  const name = text(data.name);
  const startDate = vnDate(text(data.start_time));
  const address = text(data.location_address);
  const place = [text(data.location_name), address].filter(Boolean).join(' · ');
  return {
    id: String(data.id),
    level: LEVEL_KEYWORDS.find(([pattern]) => pattern.test(name))?.[1],
    status: STATUS[text(data.status)],
    name,
    shortName: name,
    place,
    startDate,
    endDate: startDate,
    dayRange: startDate.slice(8, 10),
    disciplines: [],
    organizer: '',
    hasFullDetail: false,
  };
}

/** Every public tournament, latest start first as the server sends them. */
export async function listTournaments(
  signal?: AbortSignal,
): Promise<readonly Tournament[]> {
  const items = await apiRequest<unknown>(TOURNAMENT_API_PATHS.events, {
    method: 'GET',
    signal,
    skipAuth: true,
  });
  return Array.isArray(items) ? items.map(parseTournament) : [];
}

const MATCH_STATUS: Record<
  string,
  { readonly status: SessionStatus; readonly label: string }
> = {
  FINISHED: { status: 'done', label: 'ĐÃ XONG' },
  FIGHTING: { status: 'now', label: 'ĐANG ĐẤU' },
};
const MATCH_PENDING = { status: 'later', label: 'CHƯA ĐẤU' } as const;

const arr = (value: unknown): Wire[] =>
  Array.isArray(value)
    ? value.filter(item => typeof item === 'object' && item !== null)
    : [];

/** A corner's name, or a placeholder while the winner of the feeder bout is unknown. */
function sideName(side: unknown): string {
  const name =
    typeof side === 'object' && side !== null ? text((side as Wire).name) : '';
  return name || 'Chưa xác định';
}

/** Maps `GET /public/events/:id/schedule` (days -> mats -> matches) to day tabs with one row per match. */
export function parseSchedule(value: unknown): TournamentSchedule {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Malformed schedule: expected an object.');
  }
  const days = arr((value as Wire).days);
  return {
    days: days.map((day, index) => {
      const iso = text(day.date);
      return {
        index,
        dateLabel: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
        focus: `${arr(day.slots).length} sàn`,
        isoDate: iso,
      };
    }),
    entriesByDay: days.map(day =>
      arr(day.slots)
        .flatMap(slot =>
          arr(slot.matches).map((match): TournamentSessionEntry => {
            const state = MATCH_STATUS[text(match.status)] ?? MATCH_PENDING;
            return {
              session: {
                time: text(match.time),
                kind: text(match.round_label),
                title: `${sideName(match.red)} vs ${sideName(
                  match.blue,
                )}\n${text(match.category_name)}`,
                mats: text(slot.name),
              },
              status: state.status,
              statusLabel: state.label,
            };
          }),
        )
        .sort((a, b) => a.session.time.localeCompare(b.session.time)),
    ),
  };
}

/** Published schedule of one tournament; empty days while the organiser has not published. */
export async function getTournamentSchedule(
  id: string,
  signal?: AbortSignal,
): Promise<TournamentSchedule> {
  return parseSchedule(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.schedule(id), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}
