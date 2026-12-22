import { upcomingSessionDay } from '@jujistu/shared/utils/upcoming-session-day';

import type {
  TPaymentMethod,
  ITicketEvent,
  ITicketZone,
} from '../types/ticket.types';

/**
 * Nội dung tĩnh cho prototype v4 (Phase 1). Sẽ được thay bằng hook và service của feature
 * khi có API bán vé.
 */

export const TICKET_EVENT: ITicketEvent = {
  name: 'Giải vô địch Jujitsu Quốc gia 2026',
  venue: 'Cung thể thao Tiên Sơn · Đà Nẵng',
  venueShort: 'TIÊN SƠN · ĐÀ NẴNG',
  gate: 'Cổng 3',
  code: 'NAT',
  sessions: [
    {
      date: upcomingSessionDay(0).date,
      label: upcomingSessionDay(0).dayOfWeek,
      kind: 'Chung kết Newaza NoGi',
      kindShort: 'Chung kết NoGi',
      startTime: '19:30',
      openTime: '18:45',
      remaining: [3, 14, 0, 46],
    },
    {
      date: upcomingSessionDay(1).date,
      label: upcomingSessionDay(1).dayOfWeek,
      kind: 'Contact · vòng loại đến chung kết',
      kindShort: 'Contact',
      startTime: '08:00',
      openTime: '07:30',
      remaining: [11, 26, 120, 138],
    },
    {
      date: upcomingSessionDay(2).date,
      label: upcomingSessionDay(2).dayOfWeek,
      kind: 'Duo Classic · Lễ bế mạc',
      kindShort: 'Duo · Bế mạc',
      startTime: '18:30',
      openTime: '17:45',
      remaining: [6, 19, 64, 0],
    },
  ],
};

/** Thứ tự khớp với `ITicketSession.remaining`. */
export const ZONES: readonly ITicketZone[] = [
  {
    id: 'vip',
    name: 'VIP sát thảm',
    price: 450_000,
    rows: ['A', 'B'],
    generalAdmission: false,
    note: 'Hai hàng ghế sát khu thi đấu · kèm rashguard giải',
  },
  {
    id: 'a',
    name: 'Khán đài A',
    price: 250_000,
    rows: ['A', 'B', 'C', 'D'],
    generalAdmission: false,
    note: 'Chính diện thảm 1, cùng hướng camera phát sóng',
  },
  {
    id: 'b',
    name: 'Khán đài B',
    price: 150_000,
    generalAdmission: true,
    note: 'Ghế tự do · vào cửa theo thứ tự',
  },
  {
    id: 'c',
    name: 'Khán đài C',
    price: 150_000,
    generalAdmission: true,
    note: 'Ghế tự do · vào cửa theo thứ tự',
  },
];

export const SEATS_PER_SIDE = 4;
export const SERVICE_FEE = 5000;
export const MAX_SEATED_TICKETS = 4;
export const MAX_GENERAL_TICKETS = 6;

/** Khu ghế tự do còn nhiều hơn mức này thì hiện `TỰ DO`. */
export const GENERAL_ADMISSION_URGENT_BELOW = 4;

export const PAYMENT_METHODS: readonly TPaymentMethod[] = [
  'Ví MoMo',
  'VNPay QR',
  'Thẻ ATM',
];

export const MOCK_PAYMENT_MS = 1300;
export const MOCK_CONTACT_EMAIL = 'minh.nguyen@gmail.com';
