/**
 * Athletes feature, service layer: competition `/public/athletes` (no sign-in).
 * Flow: useAthleteList / useAthleteProfile -> this file -> apiRequest. Maps the snake_case
 * wire format to the screen models. The API never returns ID numbers or birth dates.
 */
import { apiRequest, ATHLETE_API_PATHS } from '@jujistu/shared/services/api';

import type {
  AthleteMedalCount,
  AthleteProfile,
  AthleteRival,
  AthleteSummary,
  CareerEvent,
  CareerMatch,
  CareerYear,
} from '../types/athlete.types';

const PAGE_SIZE = 100;
const MAX_PAGES = 10;

type Wire = Record<string, unknown>;

function obj(value: unknown, what: string): Wire {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected an object.`);
  }
  return value as Wire;
}
const arr = (value: unknown): Wire[] =>
  Array.isArray(value)
    ? value.filter(item => typeof item === 'object' && item !== null)
    : [];
const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

/** Names the organiser uses on the schedule, so the filter chips match what the fan sees there. */
const DISCIPLINE_LABELS: Record<string, string> = {
  JJ_GI: 'Jiu-Jitsu Gi',
  JJ_NOGI: 'Jiu-Jitsu NoGi',
};

/** `NE_WAZA` -> `Ne Waza`: discipline codes are set by the organiser, so labels are derived. */
export function disciplineLabel(code: string): string {
  const known = DISCIPLINE_LABELS[code];
  if (known) {
    return known;
  }
  return code
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map(word => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

/** Maps one item of `GET /public/athletes` to a list row. */
export function parseAthleteSummary(value: unknown): AthleteSummary {
  const data = obj(value, 'athlete');
  return {
    id: String(data.id),
    name: text(data.full_name),
    team: text(data.club_name),
    division: text(data.division),
    disciplines: (Array.isArray(data.disciplines) ? data.disciplines : [])
      .filter((code): code is string => typeof code === 'string')
      .map(disciplineLabel),
    goldMedals: count(data.gold_medals),
    hasProfile: data.has_profile !== false,
    avatarUrl: text(data.avatar_url) || undefined,
  };
}

const MEDAL: Record<
  string,
  { label: string; variant: CareerEvent['outcomeVariant'] }
> = {
  GOLD: { label: 'HCV', variant: 'accent' },
  SILVER: { label: 'HCB', variant: 'neutral' },
  BRONZE: { label: 'HCĐ', variant: 'outline' },
};
const METHOD: Record<string, string> = {
  KO: 'Knock-out',
  TKO: 'TKO',
  SUBMISSION: 'Submission',
  DECISION: 'Điểm',
  WALKOVER: 'Bỏ cuộc',
};

function parseMatch(data: Wire): CareerMatch {
  return {
    round: text(data.round),
    result: data.won === true ? 'win' : data.won === false ? 'loss' : 'pending',
    opponent: text(data.opponent_name) || 'Chưa xác định',
    team: text(data.opponent_club),
    method: METHOD[text(data.result_type)] ?? '',
    hasVideo: false,
  };
}

function parseCareerEvent(data: Wire): CareerEvent {
  const medal = MEDAL[text(data.medal)];
  const isLive = data.is_live === true;
  const date = text(data.event_date); // YYYY-MM-DD
  return {
    kind: 'event',
    id: `${String(data.event_id)}:${text(data.category_name)}`,
    dateLabel: date ? `${date.slice(8, 10)}/${date.slice(5, 7)}` : '',
    name: text(data.event_name),
    division: text(data.category_name),
    outcome: medal?.label ?? (isLive ? 'Đang thi đấu' : 'Tham dự'),
    outcomeVariant: medal?.variant ?? 'outline',
    isMedal: !!medal,
    record: `${count(data.wins)} – ${count(data.losses)}`,
    hasVideo: data.has_video === true,
    isLive,
    matches: arr(data.matches).map(parseMatch),
  };
}

/** Groups career entries by year, newest first (the API already sorts them newest first). */
function careerByYear(entries: readonly Wire[]): readonly CareerYear[] {
  const years: { year: string; items: CareerEvent[] }[] = [];
  for (const entry of entries) {
    const year = text(entry.event_date).slice(0, 4) || '—';
    let bucket = years.find(item => item.year === year);
    if (!bucket) {
      bucket = { year, items: [] };
      years.push(bucket);
    }
    bucket.items.push(parseCareerEvent(entry));
  }
  return years;
}

/** Maps `GET /public/athletes/:id` to the summary and the journey screen model. */
export function parseAthleteProfile(value: unknown): {
  athlete: AthleteSummary;
  profile: AthleteProfile;
} {
  const data = obj(value, 'athlete profile');
  const stats = obj(data.stats ?? {}, 'athlete stats');
  const medals = obj(data.medals ?? {}, 'athlete medals');
  const career = arr(data.career);
  const first = count(data.first_year);
  const last = count(data.last_year);
  const age = count(data.age);
  const avatar = text(data.avatar_url);
  const medalCounts: AthleteMedalCount[] = [
    { label: 'HCV', variant: 'accent', count: count(medals.gold) },
    { label: 'HCB', variant: 'neutral', count: count(medals.silver) },
    { label: 'HCĐ', variant: 'outline', count: count(medals.bronze) },
  ];
  const rivals: AthleteRival[] = arr(data.rivals).map(rival => {
    const wins = count(rival.wins);
    const losses = count(rival.matches) - wins;
    return {
      name: text(rival.full_name),
      team: text(rival.club_name),
      record: `${wins} – ${losses}`,
      meetings: count(rival.matches),
      trailing: wins < losses,
    };
  });
  const athlete: AthleteSummary = {
    id: String(data.id),
    name: text(data.full_name),
    team: text(data.club_name),
    division: text(career[0]?.category_name),
    disciplines: [],
    goldMedals: count(medals.gold),
    hasProfile: true,
    avatarUrl: avatar || undefined,
  };
  return {
    athlete,
    profile: {
      athleteId: athlete.id,
      overline: athlete.division.toUpperCase() || 'VẬN ĐỘNG VIÊN',
      subtitle: [athlete.team, age ? `${age} tuổi` : '']
        .filter(Boolean)
        .join(' · '),
      yearsRange: first
        ? last && last !== first
          ? `${first} – ${last}`
          : `${first}`
        : '',
      photo: avatar ? { uri: avatar } : undefined,
      stats: [
        {
          value: String(first ? (last || first) - first + 1 : 0),
          label: 'năm thi đấu',
        },
        { value: String(count(stats.matches)), label: 'trận' },
        { value: String(count(stats.wins)), label: 'thắng' },
        { value: String(count(stats.submission_wins)), label: 'submission' },
      ],
      medals: medalCounts,
      career: careerByYear(career),
      rivals,
    },
  };
}

/** Athletes with a confirmed entry at a public event, all pages; search and filter run on the client. */
export async function listAthletes(
  signal?: AbortSignal,
): Promise<readonly AthleteSummary[]> {
  const athletes: AthleteSummary[] = [];
  // The server caps a page at 100, so read pages until the reported total is reached (10 pages is a safety stop).
  for (let pageNumber = 1; pageNumber <= MAX_PAGES; pageNumber += 1) {
    const page = obj(
      await apiRequest<unknown>(
        `${ATHLETE_API_PATHS.athletes}?limit=${PAGE_SIZE}&page=${pageNumber}`,
        { method: 'GET', signal, skipAuth: true },
      ),
      'athlete page',
    );
    const items = arr(page.items);
    athletes.push(...items.map(parseAthleteSummary));
    if (items.length < PAGE_SIZE || athletes.length >= count(page.total)) {
      break;
    }
  }
  return athletes;
}

/** One athlete's public profile; 404 ATHLETE_NOT_FOUND when there is none. */
export async function getAthleteProfile(id: string, signal?: AbortSignal) {
  return parseAthleteProfile(
    await apiRequest<unknown>(ATHLETE_API_PATHS.athlete(id), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}
