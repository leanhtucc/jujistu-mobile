/**
 * Service của feature athletes: gọi `/public/athletes` (không cần đăng nhập).
 * Luồng: useAthleteList / useAthleteProfile -> service này -> apiRequest. Đổi dữ liệu snake_case
 * của API sang model cho màn hình. API không bao giờ trả số CCCD hay ngày sinh.
 */
import {
  apiRequest,
  ATHLETE_API_PATHS,
  HOME_API_PATHS,
} from '@jujistu/shared/services/api';

import type {
  IAthleteDiscipline,
  IAthleteMedalCount,
  IAthletePage,
  IAthletePageRequest,
  IAthleteProfile,
  IAthleteRival,
  IAthleteSummary,
  ICareerEvent,
  ICareerMatch,
  ICareerYear,
} from '../types/athlete.types';

// Số VĐV mỗi lần tải: đủ hơn một màn hình, vuốt tới đâu tải thêm tới đó
const PAGE_SIZE = 20;

type TWire = Record<string, unknown>;

// Các helper đọc dữ liệu API không chắc kiểu: obj (object bắt buộc), arr (mảng object), text, count
function obj(value: unknown, what: string): TWire {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected an object.`);
  }
  return value as TWire;
}
const arr = (value: unknown): TWire[] =>
  Array.isArray(value)
    ? value.filter(item => typeof item === 'object' && item !== null)
    : [];
const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

/** Tên nội dung thi mà ban tổ chức dùng trên lịch, để chip lọc khớp với những gì người xem thấy ở đó. */
const DISCIPLINE_LABELS: Record<string, string> = {
  JJ_GI: 'Jiu-Jitsu Gi',
  JJ_NOGI: 'Jiu-Jitsu NoGi',
};

/** `NE_WAZA` -> `Ne Waza`: mã nội dung thi do ban tổ chức đặt nên nhãn được suy ra từ mã. */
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

/** Đổi một phần tử của `GET /public/athletes` thành dòng danh sách. */
export function parseAthleteSummary(value: unknown): IAthleteSummary {
  const data = obj(value, 'athlete');
  return {
    id: String(data.id),
    name: text(data.full_name),
    team: text(data.club_name),
    division: text(data.division),
    goldMedals: count(data.gold_medals),
    hasProfile: data.has_profile !== false,
    avatarUrl: text(data.avatar_url) || undefined,
  };
}

// Loại huy chương và phương thức thắng của API đổi sang nhãn hiển thị
const MEDAL: Record<
  string,
  { label: string; variant: ICareerEvent['outcomeVariant'] }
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

/** Đổi một trận trong sự nghiệp; `won` chưa có nghĩa là trận chưa đấu. */
function parseMatch(data: TWire): ICareerMatch {
  return {
    round: text(data.round),
    result: data.won === true ? 'win' : data.won === false ? 'loss' : 'pending',
    opponent: text(data.opponent_name) || 'Chưa xác định',
    team: text(data.opponent_club),
    method: METHOD[text(data.result_type)] ?? '',
    hasVideo: false,
  };
}

/** Đổi một giải trong sự nghiệp, kèm huy chương, chiến tích thắng–thua và các trận. */
function parseCareerEvent(data: TWire): ICareerEvent {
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

/** Gom các giải theo năm, mới nhất trước (API đã sắp sẵn mới nhất trước). */
function careerByYear(entries: readonly TWire[]): readonly ICareerYear[] {
  const years: { year: string; items: ICareerEvent[] }[] = [];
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

/** Đổi `GET /public/athletes/:id` thành thông tin tóm tắt và model cho màn hành trình. */
export function parseAthleteProfile(value: unknown): {
  athlete: IAthleteSummary;
  profile: IAthleteProfile;
} {
  // Đọc các nhóm dữ liệu thô; thiếu nhóm nào thì coi như rỗng
  const data = obj(value, 'athlete profile');
  const stats = obj(data.stats ?? {}, 'athlete stats');
  const medals = obj(data.medals ?? {}, 'athlete medals');
  const career = arr(data.career);
  const first = count(data.first_year);
  const last = count(data.last_year);
  const age = count(data.age);
  const avatar = text(data.avatar_url);
  // Huy chương và đối thủ: tỷ số thắng–thua tính từ số lần gặp, "trailing" khi VĐV đang bị dẫn
  const medalCounts: IAthleteMedalCount[] = [
    { label: 'HCV', count: count(medals.gold) },
    { label: 'HCB', count: count(medals.silver) },
    { label: 'HCĐ', count: count(medals.bronze) },
  ];
  const rivals: IAthleteRival[] = arr(data.rivals).map(rival => {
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
  // Nội dung thi lấy từ giải gần nhất; danh sách nội dung thi chỉ có ở API danh sách
  const athlete: IAthleteSummary = {
    id: String(data.id),
    name: text(data.full_name),
    team: text(data.club_name),
    division: text(career[0]?.category_name),
    goldMedals: count(medals.gold),
    hasProfile: true,
    avatarUrl: avatar || undefined,
  };
  // Số năm thi đấu tính từ năm đầu đến năm cuối (hoặc đến năm đầu nếu chưa có năm cuối)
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

/** Tải một trang danh sách VĐV. Server xếp VĐV có ảnh trước rồi theo tên; tìm không dấu theo tên và đoàn. */
export async function listAthletesApi(
  { page, search, discipline }: IAthletePageRequest,
  signal?: AbortSignal,
): Promise<IAthletePage> {
  // Server trả 400 nếu gửi `search` hay `discipline` rỗng nên chỉ ghép vào khi có giá trị
  const params = [
    `page=${page}`,
    `limit=${PAGE_SIZE}`,
    search && `search=${encodeURIComponent(search)}`,
    discipline && `discipline=${encodeURIComponent(discipline)}`,
  ].filter(Boolean);
  const data = obj(
    await apiRequest<unknown>(
      `${ATHLETE_API_PATHS.athletes}?${params.join('&')}`,
      { method: 'GET', signal, skipAuth: true },
    ),
    'athlete page',
  );
  return {
    items: arr(data.items).map(parseAthleteSummary),
    page,
    limit: PAGE_SIZE,
    total: count(data.total),
  };
}

/** Các nội dung thi có VĐV tham gia, để làm hàng nút lọc. */
export async function listAthleteDisciplinesApi(
  signal?: AbortSignal,
): Promise<readonly IAthleteDiscipline[]> {
  const data = await apiRequest<unknown>(ATHLETE_API_PATHS.disciplines, {
    method: 'GET',
    signal,
    skipAuth: true,
  });
  return (Array.isArray(data) ? data : [])
    .filter((code): code is string => typeof code === 'string')
    .map(code => ({ code, label: disciplineLabel(code) }));
}

/** VĐV nổi bật do server chọn cho Trang chủ, để hai màn hiện cùng một người; `null` khi chưa có ai. */
export async function getSpotlightAthleteApi(
  signal?: AbortSignal,
): Promise<IAthleteSummary | null> {
  const feed = obj(
    await apiRequest<unknown>(HOME_API_PATHS.feed, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
    'home feed',
  );
  return feed.athlete_spotlight
    ? parseAthleteSummary(feed.athlete_spotlight)
    : null;
}

/** Hồ sơ công khai của một VĐV; không có thì server trả 404 ATHLETE_NOT_FOUND. */
export async function getAthleteProfileApi(id: string, signal?: AbortSignal) {
  return parseAthleteProfile(
    await apiRequest<unknown>(ATHLETE_API_PATHS.athlete(id), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}
