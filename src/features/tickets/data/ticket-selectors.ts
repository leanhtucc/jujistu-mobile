import {
  GENERAL_ADMISSION_URGENT_BELOW,
  SEATS_PER_SIDE,
  SERVICE_FEE,
  TICKET_EVENT,
  ZONES,
} from './ticket-content';
import type {
  IPurchasedTicket,
  ISeat,
  ISeatRow,
  ITicketSession,
  ITicketZone,
  IZoneAvailability,
  TZoneId,
} from '../types/ticket.types';

/** Định dạng tiền VND, ví dụ `450.000₫`. */
export function formatVnd(value: number): string {
  return `${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₫`;
}

/** Bộ sinh số ngẫu nhiên nhỏ, có tính xác định để sơ đồ ghế mock ổn định theo seed. */
function createRng(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

/** Index các ghế đã bán trong `total` ghế, sao cho còn trống đúng `left` ghế. */
export function soldIndexes(
  seed: number,
  left: number,
  total: number,
): ReadonlySet<number> {
  // Xáo trộn thứ tự ghế (Fisher-Yates) rồi lấy phần đầu làm ghế đã bán
  const random = createRng(seed);
  const order = Array.from({ length: total }, (_, index) => index);

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }

  return new Set(order.slice(0, Math.max(0, total - left)));
}

/** Vị trí của khu trong `ZONES`; cũng là index của khu trong `ITicketSession.remaining`. */
export function zoneIndex(zoneId: TZoneId): number {
  return ZONES.findIndex(zone => zone.id === zoneId);
}

/** Lấy thông tin khu theo id; id không có thì rơi về khu đầu tiên. */
export function findZone(zoneId: TZoneId): ITicketZone {
  return ZONES[Math.max(0, zoneIndex(zoneId))];
}

/** Số vé còn lại của một khu trong suất diễn. */
export function zoneRemaining(
  session: ITicketSession,
  zoneId: TZoneId,
): number {
  return session.remaining[Math.max(0, zoneIndex(zoneId))];
}

/** Giá thấp nhất trong các khu còn vé. */
export function priceFrom(session: ITicketSession): number {
  const open = ZONES.filter((_, index) => session.remaining[index] > 0);
  // Suất hết vé thì không có khu nào còn mở; dùng giá niêm yết thấp nhất thay vì Infinity
  const pool = open.length > 0 ? open : ZONES;
  return Math.min(...pool.map(zone => zone.price));
}

/** Dựng tình trạng từng khu (hết vé, đang chọn, sắp hết) và nhãn trạng thái hiển thị. */
export function buildZoneAvailability(
  session: ITicketSession,
  selectedZone: TZoneId,
): readonly IZoneAvailability[] {
  return ZONES.map((zone, index) => {
    const remaining = session.remaining[index];
    const soldOut = remaining === 0;
    const urgent = !soldOut && remaining <= GENERAL_ADMISSION_URGENT_BELOW;

    return {
      zone,
      remaining,
      soldOut,
      selected: zone.id === selectedZone,
      urgent,
      stateLabel: soldOut
        ? 'HẾT VÉ'
        : zone.generalAdmission && !urgent
        ? 'TỰ DO'
        : `CÒN ${remaining}`,
    };
  });
}

/** Dựng lưới ghế theo hàng cho khu có số ghế; khu ghế tự do trả về mảng rỗng. */
export function buildSeatRows(
  sessionIndex: number,
  session: ITicketSession,
  zone: ITicketZone,
  selectedSeats: readonly string[],
): readonly ISeatRow[] {
  if (!zone.rows) {
    return [];
  }

  // Ghế đã bán sinh từ seed theo khu và suất để sơ đồ ổn định giữa các lần render
  const perRow = SEATS_PER_SIDE * 2;
  const sold = soldIndexes(
    zoneIndex(zone.id) * 31 + sessionIndex * 7 + 3,
    zoneRemaining(session, zone.id),
    zone.rows.length * perRow,
  );

  return zone.rows.map((label, rowIndex) => {
    const seat = (offset: number): ISeat => {
      const id = `${label}${offset + 1}`;
      return {
        id,
        number: offset + 1,
        state: selectedSeats.includes(id)
          ? 'selected'
          : sold.has(rowIndex * perRow + offset)
          ? 'sold'
          : 'free',
      };
    };

    return {
      label,
      left: Array.from({ length: SEATS_PER_SIDE }, (_, k) => seat(k)),
      right: Array.from({ length: SEATS_PER_SIDE }, (_, k) =>
        seat(k + SEATS_PER_SIDE),
      ),
    };
  });
}

/** Sắp xếp mã ghế theo chữ cái hàng rồi đến số ghế. */
export function sortSeats(seats: readonly string[]): readonly string[] {
  return [...seats].sort((a, b) =>
    a[0] === b[0] ? Number(a.slice(1)) - Number(b.slice(1)) : a < b ? -1 : 1,
  );
}

/** Tính tạm tính, phí dịch vụ (theo từng vé) và tổng tiền của đơn. */
export function computePricing(zone: ITicketZone, quantity: number) {
  const subtotal = zone.price * quantity;
  const fee = SERVICE_FEE * quantity;
  return { subtotal, fee, total: subtotal + fee };
}

/** Tạo mã vé dạng `NAT-2809-4217` từ ngày của suất và seed. */
export function buildTicketCode(session: ITicketSession, seed: number): string {
  return `${TICKET_EVENT.code}-${session.date.replace('/', '')}-${String(
    seed,
  ).padStart(4, '0')}`;
}

/** Dựng vé đã mua; khu ghế tự do được đánh số "Vé 1, Vé 2…" thay cho mã ghế. */
export function buildPurchasedTicket(
  session: ITicketSession,
  zone: ITicketZone,
  seats: readonly string[],
  quantity: number,
  seed: number,
): IPurchasedTicket {
  return {
    date: session.date,
    kind: session.kind,
    startTime: session.startTime,
    openTime: session.openTime,
    zoneName: zone.name,
    seats: zone.generalAdmission
      ? Array.from({ length: quantity }, (_, index) => `Vé ${index + 1}`)
      : sortSeats(seats),
    count: quantity,
    seed,
    code: buildTicketCode(session, seed),
  };
}

/** Lưới 21×21 giống mã QR (theo hàng); ô `true` là ô tối. */
export function qrCells(seed: number): readonly boolean[] {
  // Ba ô định vị ở các góc, phần còn lại sinh ngẫu nhiên theo seed
  const size = 21;
  const random = createRng(seed);
  const finders: readonly (readonly [number, number])[] = [
    [0, 0],
    [14, 0],
    [0, 14],
  ];

  const finder = (x: number, y: number): boolean | null => {
    for (const [ox, oy] of finders) {
      const a = x - ox;
      const b = y - oy;
      if (a >= 0 && a < 7 && b >= 0 && b < 7) {
        return (
          a === 0 ||
          a === 6 ||
          b === 0 ||
          b === 6 ||
          (a >= 2 && a <= 4 && b >= 2 && b <= 4)
        );
      }
    }
    return null;
  };

  const cells: boolean[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inFinder = finder(x, y);
      const separator =
        (x === 7 && y < 8) ||
        (y === 7 && x < 8) ||
        (x === 13 && y < 8) ||
        (y === 7 && x > 12) ||
        (y === 13 && x < 8) ||
        (x === 7 && y > 12);
      cells.push(
        inFinder !== null ? inFinder : separator ? false : random() > 0.5,
      );
    }
  }
  return cells;
}

/** Suất được đánh dấu sắp hết khi khán đài VIP còn ít hơn mức này. */
export const SESSION_URGENT_BELOW = 4;
