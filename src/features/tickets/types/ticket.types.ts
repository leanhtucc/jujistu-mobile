export type TZoneId = 'vip' | 'a' | 'b' | 'c';

export interface ITicketZone {
  readonly id: TZoneId;
  /** Id của khu trên server, gửi lên khi đặt vé. */
  readonly apiId: number;
  readonly name: string;
  readonly note: string;
  readonly price: number;
  /** Chữ cái các hàng ghế; rỗng với khu ghế tự do. */
  readonly rows: readonly string[];
  readonly seatsPerRow: number;
  readonly generalAdmission: boolean;
  readonly maxPerOrder: number;
  readonly capacity: number;
  readonly remaining: number;
  /** Ghế đã bán hoặc đang có người giữ. */
  readonly takenSeats: readonly string[];
}

export interface ITicketSessionInfo {
  readonly id: number;
  readonly eventName: string;
  /** Định dạng `dd/MM`, giờ Việt Nam. */
  readonly date: string;
  /** Định dạng `dd/MM/yyyy`, giờ Việt Nam. */
  readonly fullDate: string;
  readonly dayOfWeek: string;
  readonly kind: string;
  readonly kindShort: string;
  readonly startTime: string;
  readonly openTime: string;
  readonly venue: string;
  readonly gate: string;
  /** Thời điểm bắt đầu (epoch ms). */
  readonly startsAt: number;
}

export interface ITicketSession extends ITicketSessionInfo {
  readonly zones: readonly ITicketZone[];
}

export interface ITicketOffer {
  /** Phí dịch vụ tính trên mỗi vé. */
  readonly serviceFee: number;
  readonly sessions: readonly ITicketSession[];
}

/** Chỗ fan chọn: khu có số ghế gửi `seats`, khu tự do gửi `quantity`. */
export type TTicketSelection =
  | { readonly zoneId: number; readonly seats: readonly string[] }
  | { readonly zoneId: number; readonly quantity: number };

export type TTicketOrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export interface IOrderTicket {
  /** Mã ghế như `A3`, hoặc `Vé 1` với khu ghế tự do. */
  readonly label: string;
  /** Nội dung mã QR; null khi đơn chưa thanh toán. */
  readonly code: string | null;
  readonly used: boolean;
}

export interface ITicketOrder {
  readonly code: string;
  readonly status: TTicketOrderStatus;
  readonly session: ITicketSessionInfo;
  readonly zoneName: string;
  readonly quantity: number;
  readonly total: number;
  readonly expiresAt: string;
  readonly cancelReason: string | null;
  readonly tickets: readonly IOrderTicket[];
}

export type TSeatState = 'free' | 'sold' | 'selected';

export interface ISeat {
  readonly id: string;
  readonly number: number;
  readonly state: TSeatState;
}

export interface ISeatRow {
  readonly label: string;
  readonly left: readonly ISeat[];
  readonly right: readonly ISeat[];
}

export interface IZoneAvailability {
  readonly zone: ITicketZone;
  readonly soldOut: boolean;
  readonly selected: boolean;
  /** `CÒN 3`, `TỰ DO`, `HẾT VÉ` hoặc `KHÔNG BÁN`. */
  readonly stateLabel: string;
  readonly urgent: boolean;
}

/** Buổi có vé rút gọn cho Trang chủ. */
export interface ITicketHighlight {
  readonly id: string;
  readonly date: string;
  readonly dayOfWeek: string;
  readonly title: string;
  readonly shortKind: string;
  readonly time: string;
  readonly openTime: string;
  readonly venue: string;
  readonly fromPrice: number;
  readonly zones: readonly {
    readonly name: string;
    readonly left: number;
    readonly total: number;
    readonly percent: number;
    readonly isLow: boolean;
  }[];
}
