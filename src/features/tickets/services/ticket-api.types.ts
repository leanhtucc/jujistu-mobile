/**
 * Kiểm tra dữ liệu vé từ API (snake_case) và map sang model của feature.
 * Luồng: ticket-service -> apiRequest -> parse* (file này) -> ticket types.
 */
import type {
  IOrderTicket,
  ITicketOffer,
  ITicketOrder,
  ITicketSession,
  ITicketSessionInfo,
  ITicketZone,
  TTicketOrderStatus,
  TZoneId,
} from '../types/ticket.types';

const ZONE_IDS: Record<string, TZoneId> = {
  VIP: 'vip',
  A: 'a',
  B: 'b',
  C: 'c',
};
const STATUSES: readonly TTicketOrderStatus[] = [
  'PENDING_PAYMENT',
  'PAID',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
];
const DAY_LABELS = [
  'CHỦ NHẬT',
  'THỨ HAI',
  'THỨ BA',
  'THỨ TƯ',
  'THỨ NĂM',
  'THỨ SÁU',
  'THỨ BẢY',
];
// Giải diễn ra ở Việt Nam nên luôn hiện giờ Việt Nam (UTC+7), kể cả khi máy đặt múi giờ khác
const VN_OFFSET_MS = 7 * 60 * 60_000;

type TData = Record<string, unknown>;

/** Ép giá trị về object, nếu không phải thì ném lỗi dữ liệu sai định dạng. */
function record(value: unknown, what: string): TData {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected an object.`);
  }
  return value as TData;
}

/** Ép giá trị về mảng, nếu không phải thì ném lỗi dữ liệu sai định dạng. */
function list(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected a list.`);
  }
  return value;
}

/** Đọc field số hữu hạn bắt buộc, thiếu hoặc sai kiểu thì ném lỗi. */
function num(data: TData, key: string, what: string): number {
  const value = data[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Malformed ${what}: ${key} is not a number.`);
  }
  return value;
}

/** Đọc field chuỗi bắt buộc, thiếu hoặc sai kiểu thì ném lỗi. */
function str(data: TData, key: string, what: string): string {
  const value = data[key];
  if (typeof value !== 'string') {
    throw new Error(`Malformed ${what}: ${key} is not a string.`);
  }
  return value;
}

/** Tách thời điểm ISO thành ngày, thứ và giờ theo giờ Việt Nam. */
function vietnamTime(iso: string) {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) {
    throw new Error('Malformed ticket session: invalid date.');
  }
  const local = new Date(time + VN_OFFSET_MS);
  const [year, month, day] = local.toISOString().slice(0, 10).split('-');
  return {
    time,
    date: `${day}/${month}`,
    fullDate: `${day}/${month}/${year}`,
    dayOfWeek: DAY_LABELS[local.getUTCDay()],
    clock: local.toISOString().slice(11, 16),
  };
}

/** Parse thông tin chung của một buổi. */
function parseSessionInfo(value: unknown): ITicketSessionInfo {
  const data = record(value, 'ticket session');
  const text = (key: string) => str(data, key, 'ticket session');
  const start = vietnamTime(text('starts_at'));
  return {
    id: num(data, 'id', 'ticket session'),
    eventName: text('event_name'),
    date: start.date,
    fullDate: start.fullDate,
    dayOfWeek: start.dayOfWeek,
    kind: text('name'),
    kindShort: text('short_name'),
    startTime: start.clock,
    openTime: vietnamTime(text('doors_open_at')).clock,
    venue: text('venue'),
    gate: text('gate'),
    startsAt: start.time,
  };
}

/** Parse một khu; `rows` rỗng nghĩa là khu ghế tự do. */
function parseZone(value: unknown): ITicketZone {
  const data = record(value, 'ticket zone');
  const id = ZONE_IDS[str(data, 'code', 'ticket zone')];
  if (!id) {
    throw new Error('Malformed ticket zone: unknown code.');
  }
  const rows = list(data.rows, 'ticket zone rows').map(String);
  return {
    id,
    apiId: num(data, 'id', 'ticket zone'),
    name: str(data, 'name', 'ticket zone'),
    note: str(data, 'note', 'ticket zone'),
    price: num(data, 'price', 'ticket zone'),
    rows,
    seatsPerRow: num(data, 'seats_per_row', 'ticket zone'),
    generalAdmission: rows.length === 0,
    maxPerOrder: num(data, 'max_per_order', 'ticket zone'),
    capacity: num(data, 'capacity', 'ticket zone'),
    remaining: num(data, 'available', 'ticket zone'),
    takenSeats: list(data.taken_seats, 'taken seats').map(String),
  };
}

/** Parse các buổi đang bán vé. */
export function parseTicketOffer(value: unknown): ITicketOffer {
  const data = record(value, 'ticket offer');
  return {
    serviceFee: num(data, 'service_fee', 'ticket offer'),
    sessions: list(data.items, 'ticket sessions').map(
      (item): ITicketSession => ({
        ...parseSessionInfo(item),
        zones: list(record(item, 'ticket session').zones, 'ticket zones').map(
          parseZone,
        ),
      }),
    ),
  };
}

/** Parse một vé trong đơn; vé ghế tự do được đánh số theo thứ tự. */
function parseOrderTicket(value: unknown, index: number): IOrderTicket {
  const data = record(value, 'ticket');
  return {
    label: typeof data.seat === 'string' ? data.seat : `Vé ${index + 1}`,
    code: typeof data.code === 'string' ? data.code : null,
    used: typeof data.used_at === 'string',
  };
}

/** Parse một đơn vé. */
export function parseTicketOrder(value: unknown): ITicketOrder {
  const data = record(value, 'ticket order');
  const status = STATUSES.find(item => item === data.status);
  if (!status) {
    throw new Error('Malformed ticket order: unknown status.');
  }
  return {
    code: str(data, 'code', 'ticket order'),
    status,
    session: parseSessionInfo(data.session),
    zoneName: str(record(data.zone, 'ticket zone'), 'name', 'ticket zone'),
    quantity: num(data, 'quantity', 'ticket order'),
    total: num(data, 'total', 'ticket order'),
    expiresAt: str(data, 'expires_at', 'ticket order'),
    cancelReason:
      typeof data.cancel_reason === 'string' ? data.cancel_reason : null,
    tickets: list(data.tickets, 'tickets').map(parseOrderTicket),
  };
}

/** Parse danh sách đơn vé của fan. */
export function parseTicketOrders(value: unknown): readonly ITicketOrder[] {
  return list(record(value, 'ticket orders').items, 'ticket orders').map(
    parseTicketOrder,
  );
}

/** Parse trang form SePay tự submit. */
export function parseTicketCheckoutHtml(value: unknown): string {
  return str(record(value, 'ticket checkout'), 'html', 'ticket checkout');
}
