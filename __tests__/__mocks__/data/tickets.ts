/**
 * Ticket fixtures in the shape the commerce API returns, parsed by the real parsers.
 * Session 1 starts 26/12/2026 19:30 Vietnam time.
 */
import {
  parseTicketOffer,
  parseTicketOrder,
} from '../../../src/features/tickets/services/ticket-api.types';

const SESSION = {
  id: 1,
  event_name: 'Giải vô địch Jujitsu Quốc gia 2026',
  name: 'Chung kết Newaza NoGi',
  short_name: 'Chung kết NoGi',
  venue: 'Cung thể thao Tiên Sơn · Đà Nẵng',
  gate: 'Cổng 3',
  doors_open_at: '2026-12-26T11:45:00.000Z',
  starts_at: '2026-12-26T12:30:00.000Z',
};

const zone = (id: number, code: string, extra: object = {}) => ({
  id,
  code,
  name: code === 'VIP' ? 'VIP sát thảm' : `Khán đài ${code}`,
  note: '',
  price: 150000,
  rows: [],
  seats_per_row: 0,
  max_per_order: 6,
  capacity: 120,
  available: 120,
  taken_seats: [],
  ...extra,
});

/** Raw `GET /public/ticket-sessions` body; `zoneExtra` overrides every zone. */
export const ticketOfferBody = (zoneExtra: object = {}) => ({
  service_fee: 5000,
  items: [
    {
      ...SESSION,
      zones: [
        zone(11, 'VIP', {
          price: 450000,
          rows: ['A', 'B'],
          seats_per_row: 8,
          max_per_order: 4,
          capacity: 16,
          available: 14,
          taken_seats: ['A1', 'B8'],
          ...zoneExtra,
        }),
        zone(12, 'B', { available: 0, ...zoneExtra }),
        zone(13, 'C', zoneExtra),
      ],
    },
    {
      ...SESSION,
      id: 2,
      name: 'Contact',
      short_name: 'Contact',
      starts_at: '2026-12-27T01:00:00.000Z',
      zones: [zone(21, 'VIP', zoneExtra)],
    },
  ],
});

export const ticketOffer = (zoneExtra: object = {}) =>
  parseTicketOffer(ticketOfferBody(zoneExtra));

export const ticketSession = (zoneExtra: object = {}) =>
  ticketOffer(zoneExtra).sessions[0];

/** Raw order body; codes are present only when paid, like the server does. */
export const ticketOrderBody = (status: string, extra: object = {}) => ({
  code: 'VE261222ABCDEFGH',
  status,
  session: SESSION,
  zone: { id: 11, code: 'VIP', name: 'VIP sát thảm' },
  quantity: 2,
  unit_price: 450000,
  service_fee: 10000,
  total: 910000,
  expires_at: '2026-12-22T15:45:00.000Z',
  cancel_reason: null,
  tickets: ['A2', 'A3'].map((seat, index) => ({
    seat,
    code: status === 'PAID' ? `VJ-ABCDEFGH2345678${index + 1}` : null,
    used_at: null,
  })),
  ...extra,
});

export const ticketOrder = (status: string, extra: object = {}) =>
  parseTicketOrder(ticketOrderBody(status, extra));
