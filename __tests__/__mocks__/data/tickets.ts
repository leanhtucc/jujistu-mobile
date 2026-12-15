/**
 * Tickets test fixtures.
 * Flow: pick session/zone/seats -> confirm + pay (simulated timer) -> in-memory
 * store -> My Tickets pass (QR per seat). Fixtures cover session availability
 * variants, priced zones, purchased tickets and store seeding.
 * The real types have no ticket status (used/expired/refunded), no payment failure
 * and the store keeps a single ticket, so those variants are not modelled here.
 * Not here: tournament content (see tournaments.ts).
 */
import {
  MAX_GENERAL_TICKETS,
  MAX_SEATED_TICKETS,
} from '../../../src/features/tickets/data/ticket-content';
import {
  resetTicketStore,
  savePurchasedTicket,
} from '../../../src/features/tickets/data/ticket-store';
import type {
  TPaymentMethod,
  IPurchasedTicket,
  ITicketSession,
  ITicketZone,
} from '../../../src/features/tickets/types/ticket.types';

/** Seat caps of the purchase flow, re-exported so tests assert against the real limits. */
export const SEAT_LIMITS = {
  seated: MAX_SEATED_TICKETS,
  general: MAX_GENERAL_TICKETS,
} as const;

/** Builds a session; `remaining` order is vip, a, b, c. */
function makeSession(
  date: string,
  remaining: ITicketSession['remaining'],
  extra: Partial<ITicketSession> = {},
): ITicketSession {
  return {
    date,
    label: `FIXTURE ${date}`,
    kind: 'Fixture session',
    kindShort: 'Fixture',
    startTime: '18:00',
    openTime: '17:15',
    remaining,
    ...extra,
  };
}

/** Plenty of tickets everywhere. */
export const SESSION_AVAILABLE = makeSession('01/10', [10, 20, 100, 100]);

/** Every zone sold out: the "sold out" purchase state. */
export const SESSION_SOLD_OUT = makeSession('02/10', [0, 0, 0, 0]);

/** Only the last VIP ticket left. */
export const SESSION_LAST_VIP = makeSession('03/10', [1, 0, 0, 0]);

/** Only general admission (zones b, c) on sale; seated stands sold out. */
export const SESSION_GENERAL_ONLY = makeSession('04/10', [0, 0, 50, 60]);

/** General admission exactly at the urgent boundary (4 -> "CÒN 4") and just above (5 -> "TỰ DO"). */
export const SESSION_URGENT_BOUNDARY = makeSession('05/10', [5, 5, 4, 5]);

/** All session fixtures, for loops. */
export const SESSION_FIXTURES: readonly ITicketSession[] = [
  SESSION_AVAILABLE,
  SESSION_SOLD_OUT,
  SESSION_LAST_VIP,
  SESSION_GENERAL_ONLY,
  SESSION_URGENT_BOUNDARY,
];

/** A seated zone with a single row, for tiny deterministic seat maps. */
export const ZONE_SEATED_SMALL: ITicketZone = {
  id: 'vip',
  name: 'Fixture seated',
  price: 100_000,
  rows: ['A'],
  generalAdmission: false,
  note: 'One row',
};

/** A free-priced general admission zone (the "free ticket" edge). */
export const ZONE_FREE_GENERAL: ITicketZone = {
  id: 'c',
  name: 'Fixture free',
  price: 0,
  generalAdmission: true,
  note: 'Free entry',
};

/** Payment methods in the order the confirm sheet lists them. */
export const PAYMENT_METHOD_FIXTURES: readonly TPaymentMethod[] = [
  'Ví MoMo',
  'VNPay QR',
  'Thẻ ATM',
];

/** One seated ticket. */
export const TICKET_SINGLE_SEAT: IPurchasedTicket = {
  date: '01/10',
  kind: 'Fixture session',
  startTime: '18:00',
  openTime: '17:15',
  zoneName: 'Fixture seated',
  seats: ['A1'],
  count: 1,
  seed: 1000,
  code: 'FIX-0110-1000',
};

/** Four seats, the seated booking maximum. */
export const TICKET_MAX_SEATED: IPurchasedTicket = {
  ...TICKET_SINGLE_SEAT,
  zoneName: 'Fixture seated',
  seats: ['A1', 'A2', 'B1', 'B2'],
  count: SEAT_LIMITS.seated,
  seed: 2000,
  code: 'FIX-0110-2000',
};

/** Six general-admission tickets, the general maximum ("many tickets"). */
export const TICKET_MAX_GENERAL: IPurchasedTicket = {
  ...TICKET_SINGLE_SEAT,
  zoneName: 'Fixture general',
  seats: Array.from(
    { length: SEAT_LIMITS.general },
    (_, index) => `Vé ${index + 1}`,
  ),
  count: SEAT_LIMITS.general,
  seed: 3000,
  code: 'FIX-0110-3000',
};

/** Pass variants for QR/pass tests. */
export const TICKET_FIXTURES: readonly IPurchasedTicket[] = [
  TICKET_SINGLE_SEAT,
  TICKET_MAX_SEATED,
  TICKET_MAX_GENERAL,
];

/** Seeded in-memory store states: empty wallet, or one of the tickets above. */
export function seedTicketStore(ticket: IPurchasedTicket | null): void {
  resetTicketStore();
  if (ticket) {
    savePurchasedTicket(ticket);
  }
}
