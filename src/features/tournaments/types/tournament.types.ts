export type TTournamentLevel =
  | 'Quốc gia'
  | 'Quốc tế'
  | 'Mở rộng'
  | 'CLB'
  | 'Trẻ';

export type TTournamentLevelFilter = 'Tất cả' | TTournamentLevel;

export type TTournamentStatus = 'live' | 'upcoming' | 'done';

/** Các tab hiển thị ở màn chi tiết. */
export type TTournamentDetailTab =
  | 'Lịch thi đấu'
  | 'Kết quả'
  | 'Tổng sắp'
  | 'Nhánh đấu';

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

/** Thông tin một trận trên lịch, đủ để mở màn điểm khi trận chưa đấu (server chưa trả tên hai góc). */
export interface ITournamentMatch {
  readonly id: number;
  readonly red: string;
  readonly blue: string;
  readonly category: string;
  readonly round: string;
}

export interface ITournamentSessionEntry {
  readonly session: ITournamentSession;
  readonly status: TSessionStatus;
  readonly statusLabel: string;
  /** Chỉ trận lấy từ API mới có; phiên tĩnh không có điểm để xem. */
  readonly match?: ITournamentMatch;
}

/** `waiting`: bàn chưa mở trận; `live`: đang đấu; `finished`: bàn đã chốt kết quả. */
export type TMatchScoreStatus = 'waiting' | 'live' | 'finished';

export type TMatchCorner = 'RED' | 'BLUE';

/** Điểm một giám định chấm cho một góc trong một hiệp. */
export interface ICornerScore {
  /** Điểm kỹ thuật. */
  readonly tech: number;
  /** Điểm hiệp (thang 10), dùng để cộng tổng điểm. */
  readonly win: number;
  /** Điểm trừ. */
  readonly pen: number;
  /** Số lần kết thúc (finish). */
  readonly fin: number;
}

export interface IJudgeScore {
  /** Ghế giám định, ví dụ `J1`; server không trả tên. */
  readonly judge: string;
  /** False khi ghế này không nộp phiếu ở hiệp đó. */
  readonly approved: boolean;
  readonly red: ICornerScore;
  readonly blue: ICornerScore;
}

export interface IRoundScore {
  readonly round: number;
  readonly judges: readonly IJudgeScore[];
}

export interface IMatchCornerInfo {
  readonly name: string;
  readonly club: string;
}

/** Kết quả bàn trọng tài chốt. */
export interface IMatchResult {
  readonly winCorner: TMatchCorner;
  /** Cách thắng (`KO`, `TKO`, `SUBMISSION`, `DECISION`, `WALKOVER`); rỗng khi bàn không ghi. */
  readonly resultType: string;
  /** Hiệp kết thúc trận, null khi bàn không ghi. */
  readonly finishRound: number | null;
}

/** Trọn bảng điểm một trận; mỗi lần server gửi là thay cả bản đang hiện. */
export interface IMatchScore {
  readonly matchId: number;
  readonly status: TMatchScoreStatus;
  /** Null khi `waiting`: lấy tên hai góc từ {@link ITournamentMatch}. */
  readonly match: {
    readonly category: string;
    readonly round: string;
    readonly red: IMatchCornerInfo;
    readonly blue: IMatchCornerInfo;
  } | null;
  readonly rounds: readonly IRoundScore[];
  /** Null khi chưa chốt. Người thắng lấy ở đây, không suy từ tổng điểm. */
  readonly result: IMatchResult | null;
  /** Mốc đổi gần nhất (ISO), null khi chưa có điểm. */
  readonly updatedAt: string | null;
}

/** Hạng mục thi đấu đã công bố sơ đồ. */
export interface IBracketCategory {
  readonly id: number;
  readonly name: string;
}

/** `bye`: miễn đấu, người ở góc đỏ vào thẳng vòng sau. */
export type TBracketMatchStatus = 'waiting' | 'live' | 'finished' | 'bye';

export interface IBracketSide {
  /** Tên VĐV, hoặc chữ giữ chỗ của server như `Thắng trận #3`. */
  readonly name: string;
  readonly club: string;
  /** False khi chưa biết ai vào góc này. */
  readonly isKnown: boolean;
  readonly isWinner: boolean;
}

export interface IBracketMatch {
  readonly id: number;
  /** Số trận; null khi chưa xếp lịch. */
  readonly bout: number | null;
  readonly status: TBracketMatchStatus;
  readonly red: IBracketSide;
  readonly blue: IBracketSide;
  /** Cách thắng, ví dụ `KO`; rỗng khi trận chưa xong. */
  readonly resultText: string;
}

export interface IBracketRound {
  readonly label: string;
  readonly matches: readonly IBracketMatch[];
}

/** Sơ đồ của một hạng mục, vòng đầu đứng trước; loại trực tiếp và vòng tròn dùng chung khuôn này. */
export interface IBracket {
  readonly rounds: readonly IBracketRound[];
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
