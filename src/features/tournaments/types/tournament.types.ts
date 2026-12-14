export type TournamentLevel =
  | 'Quốc gia'
  | 'Quốc tế'
  | 'Mở rộng'
  | 'CLB'
  | 'Trẻ';

export type TournamentLevelFilter = 'Tất cả' | TournamentLevel;

export type TournamentStatus = 'live' | 'upcoming' | 'done';

/** Các tab hiển thị ở màn chi tiết. Tab nhánh đấu nằm ngoài phạm vi Phase 1. */
export type TournamentDetailTab = 'Lịch thi đấu' | 'Kết quả' | 'Tổng sắp';

export interface TournamentStat {
  readonly value: string;
  readonly label: string;
}

export interface Tournament {
  readonly id: string;
  /** Không có ở giải từ API vì server chưa có trường cấp giải. */
  readonly level?: TournamentLevel;
  /** Do server đặt cho giải từ API; giải tĩnh suy ra từ ngày. */
  readonly status?: TournamentStatus;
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
  readonly stats?: readonly TournamentStat[];
  /** Giải đầy đủ có lịch thi đấu, kết quả và bảng tổng sắp. */
  readonly hasFullDetail: boolean;
}

export interface TournamentSection {
  readonly status: TournamentStatus;
  readonly title: string;
  readonly countLabel: string;
  readonly items: readonly TournamentListEntry[];
}

export interface TournamentListEntry {
  readonly tournament: Tournament;
  readonly status: TournamentStatus;
  readonly statusLabel: string;
  readonly monthLabel: string;
  readonly year: string;
}

export type TournamentSessionKind =
  | 'VÒNG LOẠI'
  | 'BÁN KẾT'
  | 'CHUNG KẾT'
  | 'KHAI MẠC'
  | 'BẾ MẠC';

export interface TournamentSession {
  readonly time: string;
  /** Phiên tĩnh dùng {@link TournamentSessionKind}; trận từ API dùng nhãn vòng đấu. */
  readonly kind: TournamentSessionKind | string;
  readonly title: string;
  readonly mats: string;
  /** Đánh dấu trận đối đầu nổi bật nhất trong ngày. */
  readonly isFaceOff?: boolean;
}

export type SessionStatus = 'done' | 'now' | 'soon' | 'later';

export interface TournamentSessionEntry {
  readonly session: TournamentSession;
  readonly status: SessionStatus;
  readonly statusLabel: string;
}

export type MedalKind = 'HCV' | 'HCB' | 'HCĐ';

export interface MedalWinner {
  readonly medal: MedalKind;
  readonly name: string;
  readonly team: string;
  /** Có khi VĐV có màn hồ sơ. */
  readonly athleteId?: string;
}

export interface DivisionResult {
  readonly division: string;
  readonly finalSummary: string;
  readonly medals: readonly MedalWinner[];
}

export interface MedalTableRow {
  readonly rank: number;
  readonly team: string;
  readonly gold: number;
  readonly silver: number;
  readonly bronze: number;
  readonly total: number;
}

export interface TournamentDay {
  readonly index: number;
  readonly dateLabel: string;
  readonly focus: string;
  /** Ngày ISO `YYYY-MM-DD`; chỉ ngày lấy từ API mới có. */
  readonly isoDate?: string;
}

/** Các ngày và danh sách phiên theo ngày của một giải tải từ API. */
export interface TournamentSchedule {
  readonly days: readonly TournamentDay[];
  readonly entriesByDay: readonly (readonly TournamentSessionEntry[])[];
}
