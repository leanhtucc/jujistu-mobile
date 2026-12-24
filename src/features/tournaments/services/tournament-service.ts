/**
 * Service của feature tournaments: gọi `/public/events` (không cần đăng nhập).
 * Luồng: useTournaments -> service này -> apiRequest. Đổi dữ liệu snake_case của API sang
 * `ITournament`. API không có cấp giải, ngày kết thúc, nội dung thi và đơn vị tổ chức nên các trường này để trống.
 */
import { apiRequest, TOURNAMENT_API_PATHS } from '@jujistu/shared/services/api';

import type {
  IDivisionResult,
  IMedalWinner,
  TMedalKind,
  TSessionStatus,
  ITournament,
  ITournamentResults,
  TTournamentLevel,
  ITournamentSchedule,
  ITournamentSessionEntry,
  TTournamentStatus,
} from '../types/tournament.types';

type TWire = Record<string, unknown>;

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

const STATUS: Record<string, TTournamentStatus> = {
  UPCOMING: 'upcoming',
  LIVE: 'live',
  ENDED: 'done',
};

// shortcut: cấp giải được đoán từ tên sự kiện vì API chưa có trường này; bỏ khi API bổ sung.
const LEVEL_KEYWORDS: readonly (readonly [RegExp, TTournamentLevel])[] = [
  [/quốc gia/i, 'Quốc gia'],
  [/quốc tế|asiad/i, 'Quốc tế'],
  [/mở rộng/i, 'Mở rộng'],
  [/clb|câu lạc bộ/i, 'CLB'],
  [/trẻ/i, 'Trẻ'],
];

/** Ngày theo lịch Việt Nam `YYYY-MM-DD` của một thời điểm ISO (app và sự kiện đều theo UTC+7). */
function vnDate(iso: string): string {
  const ms = Date.parse(iso);
  return new Date((Number.isFinite(ms) ? ms : 0) + 7 * 3_600_000)
    .toISOString()
    .slice(0, 10);
}

/** Đổi một phần tử của `GET /public/events` thành giải đấu (chưa có lịch và kết quả). */
export function parseTournament(value: unknown): ITournament {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Malformed tournament: expected an object.');
  }
  const data = value as TWire;
  const name = text(data.name);
  const startDate = vnDate(text(data.start_time));
  const address = text(data.location_address);
  const place = [text(data.location_name), address].filter(Boolean).join(' · ');
  // API chỉ có thời điểm bắt đầu nên ngày kết thúc lấy bằng ngày bắt đầu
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

/** Toàn bộ giải công khai, giữ nguyên thứ tự server trả về (bắt đầu muộn nhất trước). */
export async function listTournamentsApi(
  signal?: AbortSignal,
): Promise<readonly ITournament[]> {
  const items = await apiRequest<unknown>(TOURNAMENT_API_PATHS.events, {
    method: 'GET',
    signal,
    skipAuth: true,
  });
  return Array.isArray(items) ? items.map(parseTournament) : [];
}

// Trạng thái trận từ API đổi sang trạng thái phiên; trận chưa đấu dùng MATCH_PENDING
const MATCH_STATUS: Record<
  string,
  { readonly status: TSessionStatus; readonly label: string }
> = {
  FINISHED: { status: 'done', label: 'ĐÃ XONG' },
  FIGHTING: { status: 'now', label: 'ĐANG ĐẤU' },
};
const MATCH_PENDING = { status: 'later', label: 'CHƯA ĐẤU' } as const;

const arr = (value: unknown): TWire[] =>
  Array.isArray(value)
    ? value.filter(item => typeof item === 'object' && item !== null)
    : [];

/** Tên một góc đấu, hoặc chuỗi thay thế khi chưa biết người thắng ở trận trước. */
function sideName(side: unknown): string {
  const name =
    typeof side === 'object' && side !== null ? text((side as TWire).name) : '';
  return name || 'Chưa xác định';
}

/** Đổi `GET /public/events/:id/schedule` (ngày -> sàn -> trận) thành các tab ngày, mỗi trận một dòng. */
export function parseSchedule(value: unknown): ITournamentSchedule {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Malformed schedule: expected an object.');
  }
  const days = arr((value as TWire).days);
  return {
    // Mỗi ngày là một tab; phần "focus" hiển thị số sàn đấu
    days: days.map((day, index) => {
      const iso = text(day.date);
      return {
        index,
        dateLabel: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
        focus: `${arr(day.slots).length} sàn`,
        isoDate: iso,
      };
    }),
    // Gộp trận của mọi sàn trong ngày thành các dòng phiên, sắp theo giờ
    entriesByDay: days.map(day =>
      arr(day.slots)
        .flatMap(slot =>
          arr(slot.matches).map((match): ITournamentSessionEntry => {
            const state = MATCH_STATUS[text(match.status)] ?? MATCH_PENDING;
            const red = sideName(match.red);
            const blue = sideName(match.blue);
            const round = text(match.round_label);
            const category = text(match.category_name);
            return {
              session: {
                time: text(match.time),
                kind: round,
                title: `${red} vs ${blue}\n${category}`,
                mats: text(slot.name),
              },
              status: state.status,
              statusLabel: state.label,
              // Mã trận là khoá để hỏi điểm trực tiếp
              match: { id: Number(match.id), red, blue, category, round },
            };
          }),
        )
        .sort((a, b) => a.session.time.localeCompare(b.session.time)),
    ),
  };
}

/** Lịch đã công bố của một giải; chưa công bố thì danh sách ngày rỗng. */
export async function getTournamentScheduleApi(
  id: string,
  signal?: AbortSignal,
): Promise<ITournamentSchedule> {
  return parseSchedule(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.schedule(id), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

const wires = (value: unknown): readonly TWire[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is TWire => typeof item === 'object' && item !== null,
      )
    : [];

const count = (value: unknown): number =>
  typeof value === 'number' ? value : 0;

/**
 * Đổi `GET /public/events/:id/results` thành kết quả theo nội dung và bảng tổng sắp.
 * Nội dung chưa có huy chương nào bị bỏ qua; thứ hạng theo thứ tự server đã xếp.
 */
export function parseResults(value: unknown): ITournamentResults {
  const data = (value ?? {}) as TWire;
  const winners = (medal: TMedalKind, entry: unknown): IMedalWinner[] =>
    wires(Array.isArray(entry) ? entry : [entry]).map(winner => ({
      medal,
      name: text(winner.name),
      team: text(winner.unit),
    }));

  const results: IDivisionResult[] = wires(data.podiums)
    .map(podium => ({
      division: text(podium.name),
      medals: [
        ...winners('HCV', podium.gold),
        ...winners('HCB', podium.silver),
        ...winners('HCĐ', podium.bronze),
      ],
    }))
    .filter(result => result.medals.length > 0);

  return {
    results,
    medalTable: wires(data.tally).map((row, index) => ({
      rank: index + 1,
      team: text(row.name),
      gold: count(row.gold),
      silver: count(row.silver),
      bronze: count(row.bronze),
      total: count(row.total),
    })),
  };
}

/** Kết quả và tổng sắp công khai của một giải; giải chưa có huy chương trả về danh sách rỗng. */
export async function getTournamentResultsApi(
  id: string,
  signal?: AbortSignal,
): Promise<ITournamentResults> {
  return parseResults(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.results(id), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}
