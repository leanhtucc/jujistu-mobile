import { useCallback, useMemo, useState } from 'react';

import {
  NATIONAL_TODAY_INDEX,
  TOURNAMENT_MOCK_NOW_MINUTES,
} from '../data/tournament-content';
import {
  buildMedalTable,
  buildResults,
  buildSessionEntries,
  findTournament,
  formatDateRange,
  getStatusLabel,
  getTournamentDays,
  getTournamentStatus,
  parseIsoDate,
  todayIso,
} from '../data/tournament-selectors';
import {
  useTournamentResults,
  useTournamentSchedule,
  useTournaments,
} from './use-tournaments';
import type {
  IDivisionResult,
  IMedalTableRow,
  ITournament,
  ITournamentDay,
  TTournamentDetailTab,
  ITournamentSessionEntry,
  TTournamentStatus,
} from '../types/tournament.types';

// Các tab đầy đủ; giải từ API chỉ hiện tab nào server đã có dữ liệu
export const TOURNAMENT_DETAIL_TABS: readonly TTournamentDetailTab[] = [
  'Lịch thi đấu',
  'Kết quả',
  'Tổng sắp',
];

const NO_ITEMS: readonly never[] = [];
const NO_DAY: ITournamentDay = { index: 0, dateLabel: '', focus: '' };

export type TTournamentCtaKind = 'watch' | 'remind' | 'replay';

export interface ITournamentCta {
  readonly kind: TTournamentCtaKind;
  readonly label: string;
}

export interface ITournamentInfoRow {
  readonly label: string;
  readonly value: string;
}

export interface IUseTournamentDetailOptions {
  readonly tournamentId: string;
  readonly initialTab?: string;
  /** Ngày ISO được coi là "hôm nay"; mặc định là ngày thật theo giờ Việt Nam. */
  readonly today?: string;
  readonly nowMinutes?: number;
}

export interface IUseTournamentDetailResult {
  readonly tournament: ITournament | null;
  /** Danh sách giải đang tải lần đầu nên chưa kết luận được là không có giải. */
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
  readonly status: TTournamentStatus;
  readonly statusLabel: string;
  readonly dateRange: string;
  /** True khi có ít nhất một tab để hiển thị (giải tĩnh đầy đủ, hoặc API có lịch hay kết quả). */
  readonly hasTabs: boolean;
  readonly tabs: readonly TTournamentDetailTab[];
  readonly activeTab: TTournamentDetailTab;
  readonly selectTab: (tab: TTournamentDetailTab) => void;
  readonly days: readonly ITournamentDay[];
  readonly activeDay: ITournamentDay;
  /** Vị trí của hôm nay trong `days`, hoặc `null` khi giải đã kết thúc. */
  readonly todayIndex: number | null;
  readonly selectDay: (index: number) => void;
  readonly sessions: readonly ITournamentSessionEntry[];
  readonly results: readonly IDivisionResult[];
  readonly medalTable: readonly IMedalTableRow[];
  readonly infoRows: readonly ITournamentInfoRow[];
  readonly briefNote: string;
  readonly cta: ITournamentCta;
  readonly reminded: boolean;
  readonly toggleReminder: () => void;
}

/** Chọn tab ban đầu từ tham số; giá trị không hợp lệ (vd tab nhánh đấu) rơi về tab lịch thi đấu. */
function resolveInitialTab(
  initialTab: string | undefined,
): TTournamentDetailTab {
  return (
    TOURNAMENT_DETAIL_TABS.find(tab => tab === initialTab) ?? 'Lịch thi đấu'
  );
}

/** Nút hành động chính theo trạng thái giải: xem trực tiếp, nhắc lịch hoặc xem phát lại. */
function resolveCta(
  status: TTournamentStatus,
  reminded: boolean,
): ITournamentCta {
  if (status === 'live') {
    return { kind: 'watch', label: 'Xem trực tiếp trên YouTube' };
  }
  if (status === 'upcoming') {
    return {
      kind: 'remind',
      label: reminded ? 'Đã bật nhắc lịch giải' : 'Nhắc tôi khi có lịch',
    };
  }
  return { kind: 'replay', label: 'Xem video phát lại' };
}

/**
 * Hook view model màn chi tiết giải: tab, ngày lịch đang chọn, kết quả, tổng sắp và nút hành động chính.
 * `today` / `nowMinutes` truyền được từ ngoài để test không phụ thuộc đồng hồ thật.
 */
export function useTournamentDetail({
  tournamentId,
  initialTab,
  today = todayIso(),
  nowMinutes = TOURNAMENT_MOCK_NOW_MINUTES,
}: IUseTournamentDetailOptions): IUseTournamentDetailResult {
  // Tìm giải trong danh sách dùng chung với màn danh sách (cùng một query)
  const { tournaments, isLoading, isError, retry } = useTournaments();
  const tournament = useMemo(
    () => findTournament(tournamentId, tournaments) ?? null,
    [tournamentId, tournaments],
  );
  // Giải từ API có trạng thái do server trả; giải tĩnh giữ các tab của prototype
  const remote = tournament?.status !== undefined;
  const remoteSchedule = useTournamentSchedule(tournamentId, remote);
  const remoteResults = useTournamentResults(tournamentId, remote);
  const days = useMemo(
    () => (remote ? remoteSchedule?.days ?? [] : getTournamentDays()),
    [remote, remoteSchedule],
  );

  // Trạng thái giải và vị trí "hôm nay" trong danh sách ngày (null khi giải không diễn ra hôm nay)
  const resolved = useMemo(
    () =>
      tournament
        ? getTournamentStatus(tournament, parseIsoDate(today))
        : { status: 'done' as const, daysUntilStart: 0 },
    [tournament, today],
  );
  const status = resolved.status;
  const remoteToday = remote
    ? days.findIndex(day => day.isoDate === today)
    : -1;
  const todayIndex = remote
    ? remoteToday >= 0
      ? remoteToday
      : null
    : status === 'live'
    ? NATIONAL_TODAY_INDEX
    : null;

  // State UI: tab, ngày được chọn tay (mặc định hôm nay, hoặc ngày đầu/cuối) và trạng thái nhắc lịch
  const [pickedTab, setActiveTab] = useState<TTournamentDetailTab>(() =>
    resolveInitialTab(initialTab),
  );
  const [pickedDay, setDayIndex] = useState<number | null>(null);
  const dayIndex = pickedDay ?? todayIndex ?? (remote ? 0 : days.length - 1);
  const [reminded, setReminded] = useState(false);
  const toggleReminder = useCallback(() => setReminded(value => !value), []);

  // Phiên, kết quả, tổng sắp: giải từ API lấy theo server, giải tĩnh dựng từ dữ liệu mẫu
  const sessions = useMemo(
    () =>
      remote
        ? remoteSchedule?.entriesByDay[dayIndex] ?? []
        : buildSessionEntries(dayIndex, { todayIndex, nowMinutes }),
    [remote, remoteSchedule, dayIndex, todayIndex, nowMinutes],
  );
  const results = useMemo(
    () => (remote ? remoteResults?.results ?? NO_ITEMS : buildResults(status)),
    [remote, remoteResults, status],
  );
  const medalTable = useMemo(
    () => (remote ? remoteResults?.medalTable ?? NO_ITEMS : buildMedalTable()),
    [remote, remoteResults],
  );

  // Giải từ API chỉ hiện tab có dữ liệu; tab đang chọn chưa có dữ liệu thì tạm hiện tab đầu tiên
  const tabs = useMemo(
    () =>
      remote
        ? TOURNAMENT_DETAIL_TABS.filter(
            tab =>
              ({
                'Lịch thi đấu': days,
                'Kết quả': results,
                'Tổng sắp': medalTable,
              }[tab].length > 0),
          )
        : TOURNAMENT_DETAIL_TABS,
    [remote, days, results, medalTable],
  );
  const activeTab = tabs.includes(pickedTab)
    ? pickedTab
    : tabs[0] ?? 'Lịch thi đấu';

  // Các dòng thông tin cơ bản; bỏ dòng không có giá trị (vd giải API không có cấp giải, đơn vị tổ chức)
  const infoRows = useMemo<readonly ITournamentInfoRow[]>(
    () =>
      tournament
        ? [
            { label: 'Cấp giải', value: tournament.level ?? '' },
            { label: 'Thời gian', value: formatDateRange(tournament) },
            { label: 'Địa điểm', value: tournament.place },
            { label: 'Nội dung', value: tournament.disciplines.join(', ') },
            { label: 'Đơn vị tổ chức', value: tournament.organizer },
          ].filter(row => row.value !== '')
        : [],
    [tournament],
  );

  return {
    tournament,
    isLoading,
    isError,
    retry,
    status,
    statusLabel: getStatusLabel(status, resolved.daysUntilStart),
    dateRange: tournament ? formatDateRange(tournament) : '',
    hasTabs: remote ? tabs.length > 0 : tournament?.hasFullDetail === true,
    tabs,
    activeTab,
    selectTab: setActiveTab,
    days,
    activeDay: days[dayIndex] ?? NO_DAY,
    todayIndex,
    selectDay: setDayIndex,
    sessions,
    results,
    medalTable,
    infoRows,
    briefNote:
      status === 'upcoming'
        ? 'Lịch thi đấu chi tiết và danh sách VĐV sẽ được cập nhật trước ngày khai mạc.'
        : 'Kết quả chi tiết của giải đang được cập nhật lên hệ thống.',
    cta: resolveCta(status, reminded),
    reminded,
    toggleReminder,
  };
}
