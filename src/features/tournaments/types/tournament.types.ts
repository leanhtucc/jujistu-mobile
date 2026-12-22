export type TTournamentLevel =
  | 'Quốc gia'
  | 'Quốc tế'
  | 'Mở rộng'
  | 'CLB'
  | 'Trẻ';

export type TTournamentLevelFilter = 'Tất cả' | TTournamentLevel;

export type TTournamentStatus = 'live' | 'upcoming' | 'done';

/** Các tab hiển thị ở màn chi tiết. Tab nhánh đấu nằm ngoài phạm vi Phase 1. */
export type TTournamentDetailTab = 'Lịch thi đấu' | 'Kết quả' | 'Tổng sắp';

export interface ITournamentStat {
  readonly value: string;
  readonly label: string;
}

export interface ITournament {
  readonly id: string;
  /** Không có ở giải từ API vì server chưa có trường cấp giải. */
  readonly level?: TTournamentLevel;
  /** Do server đặt cho giải từ API; giải tĩnh suy ra từ ngày. */
  readonly status?: TTournamentStatus;
  readonly name: string;
  readonly shortName: string;
  readonly place: string;
  /** Ngày theo lịch ISO, `YYYY-MM-DD`. */
  readonly startDate: string;
  readonly endDate: string;
  /** Khoảng ngày để hiển thị, ví dụ `24–30`. */
  readonly dayRange: string;
  readonly disciplines: readonly string[];
  readonly organizer: string;
  readonly stats?: readonly ITournamentStat[];
  /** Giải đầy đủ có lịch thi đấu, kết quả và bảng tổng sắp. */
  readonly hasFullDetail: boolean;
}

export interface ITournamentSection {
  readonly status: TTournamentStatus;
  readonly title: string;
  readonly countLabel: string;
  readonly items: readonly ITournamentListEntry[];
}

export interface ITournamentListEntry {
  readonly tournament: ITournament;
  readonly status: TTournamentStatus;
  readonly statusLabel: string;
  readonly monthLabel: string;
  readonly year: string;
}

export type TTournamentSessionKind =
  | 'VÒNG LOẠI'
  | 'BÁN KẾT'
  | 'CHUNG KẾT'
  | 'KHAI MẠC'
  | 'BẾ MẠC';

export interface ITournamentSession {
  readonly time: string;
  /** Phiên tĩnh dùng {@link TTournamentSessionKind}; trận từ API dùng nhãn vòng đấu. */
  readonly kind: TTournamentSessionKind | string;
  readonly title: string;
  readonly mats: string;
  /** Đánh dấu trận đối đầu nổi bật nhất trong ngày. */
  readonly isFaceOff?: boolean;
}

export type TSessionStatus = 'done' | 'now' | 'soon' | 'later';

export interface ITournamentSessionEntry {
  readonly session: ITournamentSession;
  readonly status: TSessionStatus;
  readonly statusLabel: string;
}

export type TMedalKind = 'HCV' | 'HCB' | 'HCĐ';

export interface IMedalWinner {
  readonly medal: TMedalKind;
  readonly name: string;
  readonly team: string;
  /** Có khi VĐV có màn hồ sơ. */
  readonly athleteId?: string;
}

export interface IDivisionResult {
  readonly division: string;
  /** Tóm tắt trận chung kết; API không trả nên giải từ server không có. */
  readonly finalSummary?: string;
  readonly medals: readonly IMedalWinner[];
}

export interface IMedalTableRow {
  readonly rank: number;
  readonly team: string;
  readonly gold: number;
  readonly silver: number;
  readonly bronze: number;
  readonly total: number;
}

export interface ITournamentDay {
  readonly index: number;
  readonly dateLabel: string;
  readonly focus: string;
  /** Ngày ISO `YYYY-MM-DD`; chỉ ngày lấy từ API mới có. */
  readonly isoDate?: string;
}

/** Kết quả theo nội dung và bảng tổng sắp của một giải tải từ API. */
export interface ITournamentResults {
  readonly results: readonly IDivisionResult[];
  readonly medalTable: readonly IMedalTableRow[];
}

/** Các ngày và danh sách phiên theo ngày của một giải tải từ API. */
export interface ITournamentSchedule {
  readonly days: readonly ITournamentDay[];
  readonly entriesByDay: readonly (readonly ITournamentSessionEntry[])[];
}
