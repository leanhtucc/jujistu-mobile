export type TZoneId = 'vip' | 'a' | 'b' | 'c';

export interface ITicketZone {
  readonly id: TZoneId;
  readonly name: string;
  readonly price: number;
  /** Chữ cái các hàng của khán đài có số ghế; không có với khu ghế tự do. */
  readonly rows?: readonly string[];
  readonly generalAdmission: boolean;
  readonly note: string;
}

export interface ITicketSession {
  /** Định dạng `dd/MM`. */
  readonly date: string;
  readonly label: string;
  readonly kind: string;
  readonly kindShort: string;
  readonly startTime: string;
  readonly openTime: string;
  /** Số vé còn lại của từng khu, theo thứ tự `vip`, `a`, `b`, `c`. */
  readonly remaining: readonly [number, number, number, number];
}

export interface ITicketEvent {
  readonly name: string;
  readonly venue: string;
  readonly venueShort: string;
  readonly gate: string;
  readonly code: string;
  readonly sessions: readonly ITicketSession[];
}

export type TPaymentMethod = 'Ví MoMo' | 'VNPay QR' | 'Thẻ ATM';

export interface IPurchasedTicket {
  readonly date: string;
  readonly kind: string;
  readonly startTime: string;
  readonly openTime: string;
  readonly zoneName: string;
  /** Mã ghế như `A3`, hoặc `Vé 1` với khu ghế tự do. */
  readonly seats: readonly string[];
  readonly count: number;
  readonly seed: number;
  readonly code: string;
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
  readonly remaining: number;
  readonly soldOut: boolean;
  readonly selected: boolean;
  /** `CÒN 3`, `TỰ DO` or `HẾT VÉ`. */
  readonly stateLabel: string;
  readonly urgent: boolean;
}
