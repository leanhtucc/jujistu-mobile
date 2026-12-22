import qrcode from 'qrcode-generator';

import type {
  ISeat,
  ISeatRow,
  ITicketHighlight,
  ITicketOffer,
  ITicketSession,
  ITicketZone,
  IZoneAvailability,
  TZoneId,
} from '../types/ticket.types';

/** Còn ít hơn hoặc bằng mức này thì báo sắp hết vé. */
export const URGENT_BELOW = 4;

// Sơ đồ luôn vẽ đủ bốn khu; khu buổi đó không mở bán dùng tên ở đây
const ZONE_NAMES: Record<TZoneId, string> = {
  vip: 'VIP sát thảm',
  a: 'Khán đài A',
  b: 'Khán đài B',
  c: 'Khán đài C',
};

/** Định dạng tiền VND, ví dụ `450.000₫`. */
export function formatVnd(value: number): string {
  return `${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₫`;
}

/** Lấy khu theo id; buổi không mở bán khu đó thì trả khu trống, sức chứa 0. */
export function findZone(session: ITicketSession, id: TZoneId): ITicketZone {
  return (
    session.zones.find(zone => zone.id === id) ?? {
      id,
      apiId: 0,
      name: ZONE_NAMES[id],
      note: '',
      price: 0,
      rows: [],
      seatsPerRow: 0,
      generalAdmission: true,
      maxPerOrder: 0,
      capacity: 0,
      remaining: 0,
      takenSeats: [],
    }
  );
}

/** Khu đang chọn nếu còn vé, không thì khu đầu tiên còn vé; hết sạch thì giữ khu đang chọn. */
export function resolveZone(session: ITicketSession, id: TZoneId): ITicketZone {
  const wanted = findZone(session, id);
  return wanted.remaining > 0
    ? wanted
    : session.zones.find(zone => zone.remaining > 0) ?? wanted;
}

/** Giá thấp nhất trong các khu còn vé; hết vé thì lấy giá niêm yết thấp nhất. */
export function priceFrom(session: ITicketSession): number {
  const open = session.zones.filter(zone => zone.remaining > 0);
  const pool = open.length > 0 ? open : session.zones;
  return pool.length > 0 ? Math.min(...pool.map(zone => zone.price)) : 0;
}

/** Dựng tình trạng bốn khu (hết vé, đang chọn, sắp hết) và nhãn trạng thái hiển thị. */
export function buildZoneAvailability(
  session: ITicketSession,
  selectedZone: TZoneId,
): readonly IZoneAvailability[] {
  return (Object.keys(ZONE_NAMES) as TZoneId[]).map(id => {
    const zone = findZone(session, id);
    const soldOut = zone.remaining === 0;
    const urgent = !soldOut && zone.remaining <= URGENT_BELOW;
    let stateLabel = `CÒN ${zone.remaining}`;
    if (zone.capacity === 0) {
      stateLabel = 'KHÔNG BÁN';
    } else if (soldOut) {
      stateLabel = 'HẾT VÉ';
    } else if (zone.generalAdmission && !urgent) {
      stateLabel = 'TỰ DO';
    }
    return { zone, soldOut, selected: id === selectedZone, urgent, stateLabel };
  });
}

/** Dựng lưới ghế theo hàng, chia hai bên lối đi; khu ghế tự do trả về mảng rỗng. */
export function buildSeatRows(
  zone: ITicketZone,
  selectedSeats: readonly string[],
): readonly ISeatRow[] {
  const half = Math.ceil(zone.seatsPerRow / 2);
  return zone.rows.map(label => {
    const seats = Array.from(
      { length: zone.seatsPerRow },
      (_, index): ISeat => {
        const id = `${label}${index + 1}`;
        const free = selectedSeats.includes(id) ? 'selected' : 'free';
        return {
          id,
          number: index + 1,
          state: zone.takenSeats.includes(id) ? 'sold' : free,
        };
      },
    );
    return { label, left: seats.slice(0, half), right: seats.slice(half) };
  });
}

/** Sắp xếp mã ghế theo chữ cái hàng rồi đến số ghế. */
export function sortSeats(seats: readonly string[]): readonly string[] {
  return [...seats].sort((a, b) =>
    a[0] === b[0] ? Number(a.slice(1)) - Number(b.slice(1)) : a < b ? -1 : 1,
  );
}

/** Tính tạm tính, phí dịch vụ (theo từng vé) và tổng tiền; server tính lại khi đặt. */
export function computePricing(
  price: number,
  serviceFee: number,
  quantity: number,
) {
  const subtotal = price * quantity;
  const fee = serviceFee * quantity;
  return { subtotal, fee, total: subtotal + fee };
}

/** Rút gọn các buổi đang bán cho Trang chủ; các khu ghế tự do gộp thành một dòng. */
export function buildTicketHighlights(
  offer: ITicketOffer,
): readonly ITicketHighlight[] {
  const row = (name: string, zones: readonly ITicketZone[]) => {
    const left = zones.reduce((sum, zone) => sum + zone.remaining, 0);
    const total = zones.reduce((sum, zone) => sum + zone.capacity, 0);
    return {
      name,
      left,
      total,
      percent: total > 0 ? Math.round((left / total) * 100) : 0,
      isLow: left <= URGENT_BELOW,
    };
  };
  return offer.sessions.map(session => {
    const general = session.zones.filter(zone => zone.generalAdmission);
    return {
      id: String(session.id),
      date: session.date,
      dayOfWeek: session.dayOfWeek,
      title: session.kind,
      shortKind: session.kindShort,
      time: session.startTime,
      openTime: session.openTime,
      venue: session.venue,
      fromPrice: priceFrom(session),
      zones: [
        ...session.zones
          .filter(zone => !zone.generalAdmission)
          .map(zone => row(zone.name, [zone])),
        ...(general.length > 0
          ? [
              row(
                general.length > 1
                  ? `Khán đài ${general
                      .map(zone => zone.id.toUpperCase())
                      .join(' · ')}`
                  : general[0].name,
                general,
              ),
            ]
          : []),
      ],
    };
  });
}

/** Mã QR của mã vé: số ô mỗi cạnh và đường vẽ SVG của các ô tối. */
export function buildQrPath(code: string): {
  readonly size: number;
  readonly path: string;
} {
  const qr = qrcode(0, 'M');
  qr.addData(code);
  qr.make();
  const size = qr.getModuleCount();
  let path = '';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (qr.isDark(y, x)) {
        path += `M${x} ${y}h1v1h-1z`;
      }
    }
  }
  return { size, path };
}
