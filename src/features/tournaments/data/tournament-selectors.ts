import {
  MEDAL_STANDINGS,
  NATIONAL_DAYS,
  NATIONAL_TODAY_INDEX,
  NATIONAL_TODAY_SESSIONS,
  RESULT_NOGI_FINAL,
  RESULTS_BASE,
  TOURNAMENTS,
} from './tournament-content';
import type {
  IDivisionResult,
  IMedalTableRow,
  TSessionStatus,
  ITournament,
  ITournamentDay,
  TTournamentLevelFilter,
  ITournamentListEntry,
  ITournamentSection,
  ITournamentSession,
  ITournamentSessionEntry,
  TTournamentStatus,
} from '../types/tournament.types';

const MS_PER_DAY = 86_400_000;
/** Một phiên được coi là đã xong sau 30 phút kể từ giờ bắt đầu. */
const SESSION_DURATION_MINUTES = 30;

/** Đổi chuỗi ngày ISO `YYYY-MM-DD` thành `Date` theo giờ địa phương (không lệch múi giờ). */
export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** Ngày hiện tại theo lịch Việt Nam (UTC+7), dạng `YYYY-MM-DD`. */
export function todayIso(): string {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Xác định trạng thái giải và số ngày còn lại đến lúc khai mạc (0 nếu không phải sắp diễn ra). */
export function getTournamentStatus(
  tournament: ITournament,
  today: Date,
): { readonly status: TTournamentStatus; readonly daysUntilStart: number } {
  const start = parseIsoDate(tournament.startDate);
  const end = parseIsoDate(tournament.endDate);

  // Giải từ API do server quyết định trạng thái (server biết ngày kết thúc thật); ngày chỉ dùng để đếm số ngày còn lại
  if (tournament.status) {
    return {
      status: tournament.status,
      daysUntilStart:
        tournament.status === 'upcoming'
          ? Math.max(
              0,
              Math.round((start.getTime() - today.getTime()) / MS_PER_DAY),
            )
          : 0,
    };
  }

  // Giải tĩnh: suy ra trạng thái từ khoảng ngày so với hôm nay
  if (today < start) {
    return {
      status: 'upcoming',
      daysUntilStart: Math.round(
        (start.getTime() - today.getTime()) / MS_PER_DAY,
      ),
    };
  }

  return { status: today > end ? 'done' : 'live', daysUntilStart: 0 };
}

/** Nhãn trạng thái hiển thị cho giải (kèm số ngày còn lại khi sắp diễn ra). */
export function getStatusLabel(
  status: TTournamentStatus,
  daysUntilStart: number,
): string {
  if (status === 'live') {
    return 'ĐANG DIỄN RA';
  }
  if (status === 'upcoming') {
    return daysUntilStart > 0 ? `CÒN ${daysUntilStart} NGÀY` : 'SẮP DIỄN RA';
  }
  return 'ĐÃ KẾT THÚC';
}

/** Nhãn tháng ngắn của khối ngày, ví dụ `TH09`. */
export function getMonthLabel(tournament: ITournament): string {
  return `TH${tournament.startDate.slice(5, 7)}`;
}

/** Chuỗi khoảng ngày đầy đủ của giải, ví dụ `24–30/09/2026`. */
export function formatDateRange(tournament: ITournament): string {
  const month = tournament.startDate.slice(5, 7);
  const year = tournament.startDate.slice(0, 4);
  return `${tournament.dayRange}/${month}/${year}`;
}

// Thứ tự hiển thị các nhóm trên danh sách giải
const SECTION_ORDER: readonly {
  readonly status: TTournamentStatus;
  readonly title: string;
}[] = [
  { status: 'live', title: 'ĐANG DIỄN RA' },
  { status: 'upcoming', title: 'SẮP DIỄN RA' },
  { status: 'done', title: 'ĐÃ KẾT THÚC' },
];

/**
 * Gom giải theo trạng thái. Giải đang và sắp diễn ra xếp theo ngày bắt đầu gần nhất,
 * giải đã kết thúc xếp theo ngày bắt đầu mới nhất.
 */
export function buildTournamentSections(
  level: TTournamentLevelFilter,
  today: Date,
  tournaments: readonly ITournament[] = TOURNAMENTS,
): readonly ITournamentSection[] {
  // Lọc theo cấp giải và tính sẵn dữ liệu hiển thị cho từng giải
  const entries: ITournamentListEntry[] = tournaments
    .filter(tournament => level === 'Tất cả' || tournament.level === level)
    .map(tournament => {
      const { status, daysUntilStart } = getTournamentStatus(tournament, today);
      return {
        tournament,
        status,
        statusLabel: getStatusLabel(status, daysUntilStart),
        monthLabel: getMonthLabel(tournament),
        year: tournament.startDate.slice(0, 4),
      };
    });

  // Chia thành các nhóm theo trạng thái, bỏ nhóm rỗng
  return SECTION_ORDER.flatMap(({ status, title }) => {
    const items = entries
      .filter(entry => entry.status === status)
      .sort((a, b) =>
        status === 'done'
          ? b.tournament.startDate.localeCompare(a.tournament.startDate)
          : a.tournament.startDate.localeCompare(b.tournament.startDate),
      );

    return items.length > 0
      ? [{ status, title, countLabel: `${items.length} giải`, items }]
      : [];
  });
}

/** Tìm giải theo id trong danh sách (mặc định là dữ liệu tĩnh). */
export function findTournament(
  id: string,
  tournaments: readonly ITournament[] = TOURNAMENTS,
): ITournament | undefined {
  return tournaments.find(tournament => tournament.id === id);
}

/** Danh sách ngày thi đấu của giải vô địch quốc gia (dữ liệu tĩnh). */
export function getTournamentDays(): readonly ITournamentDay[] {
  return NATIONAL_DAYS.map((day, index) => ({
    index,
    dateLabel: day.date,
    focus: day.focus,
  }));
}

/** Các phiên của một ngày: ngày hôm nay có lịch chi tiết, ngày khác dựng lịch mẫu theo nội dung của ngày. */
function sessionsForDay(dayIndex: number): readonly ITournamentSession[] {
  if (dayIndex === NATIONAL_TODAY_INDEX) {
    return NATIONAL_TODAY_SESSIONS;
  }

  // Bỏ phần khai mạc/bế mạc khỏi tên nội dung để dùng làm tiêu đề phiên
  const focus = NATIONAL_DAYS[dayIndex].focus
    .replace('Khai mạc · ', '')
    .replace(' · Bế mạc', '');
  const sessions: ITournamentSession[] = [
    {
      time: '08:00',
      kind: 'VÒNG LOẠI',
      title: `${focus} · các hạng cân`,
      mats: 'THẢM 1–3',
    },
    { time: '14:00', kind: 'BÁN KẾT', title: focus, mats: 'THẢM 1–2' },
    { time: '19:00', kind: 'CHUNG KẾT', title: focus, mats: 'THẢM 1' },
  ];

  // Ngày đầu có thêm lễ khai mạc, ngày cuối có thêm lễ bế mạc
  if (dayIndex === 0) {
    sessions.unshift({
      time: '07:30',
      kind: 'KHAI MẠC',
      title: 'Lễ khai mạc giải',
      mats: 'SÂN CHÍNH',
    });
  }
  if (dayIndex === NATIONAL_DAYS.length - 1) {
    sessions.push({
      time: '20:30',
      kind: 'BẾ MẠC',
      title: 'Lễ bế mạc và trao cờ đăng cai',
      mats: 'SÂN CHÍNH',
    });
  }

  return sessions;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export interface ISessionClock {
  /** Vị trí của hôm nay trong các ngày thi đấu, hoặc `null` khi giải đã kết thúc. */
  readonly todayIndex: number | null;
  readonly nowMinutes: number;
}

/** Trạng thái và nhãn của một phiên so với đồng hồ hiện tại (ngày đã qua, ngày sau, hoặc theo giờ trong ngày). */
function resolveSessionStatus(
  session: ITournamentSession,
  dayIndex: number,
  clock: ISessionClock,
): { readonly status: TSessionStatus; readonly label: string } {
  const { todayIndex, nowMinutes } = clock;

  if (todayIndex === null || dayIndex < todayIndex) {
    return { status: 'done', label: 'ĐÃ XONG' };
  }
  if (dayIndex > todayIndex) {
    return { status: 'later', label: 'SẮP DIỄN RA' };
  }

  // Hôm nay: so giờ bắt đầu với giờ hiện tại
  const start = toMinutes(session.time);
  if (start + SESSION_DURATION_MINUTES <= nowMinutes) {
    return { status: 'done', label: 'ĐÃ XONG' };
  }
  if (start <= nowMinutes) {
    return { status: 'now', label: 'ĐANG DIỄN RA' };
  }
  return { status: 'soon', label: `CÒN ${start - nowMinutes} PHÚT` };
}

/** Gắn trạng thái và nhãn thời gian cho các phiên của một ngày. */
export function buildSessionEntries(
  dayIndex: number,
  clock: ISessionClock,
): readonly ITournamentSessionEntry[] {
  return sessionsForDay(dayIndex).map(session => {
    const { status, label } = resolveSessionStatus(session, dayIndex, clock);
    return { session, status, statusLabel: label };
  });
}

/** Kết quả hiển thị; giải đã kết thúc có thêm chung kết NoGi của ngày thứ 5. */
export function buildResults(
  status: TTournamentStatus,
): readonly IDivisionResult[] {
  return status === 'done'
    ? [RESULT_NOGI_FINAL, ...RESULTS_BASE]
    : RESULTS_BASE;
}

/** Dựng bảng tổng sắp huy chương: thứ hạng theo thứ tự có sẵn, tổng là vàng + bạc + đồng. */
export function buildMedalTable(): readonly IMedalTableRow[] {
  return MEDAL_STANDINGS.map(([team, gold, silver, bronze], index) => ({
    rank: index + 1,
    team,
    gold,
    silver,
    bronze,
    total: gold + silver + bronze,
  }));
}
