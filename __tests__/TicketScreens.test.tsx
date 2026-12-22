import {
  MyTicketsScreen,
  TicketPurchaseScreen,
} from '@jujistu/features/tickets';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  buildQrPath,
  buildSeatRows,
  buildTicketHighlights,
  buildZoneAvailability,
  computePricing,
  priceFrom,
  resolveZone,
  sortSeats,
} from '../src/features/tickets/data/ticket-selectors';
import { parseTicketOffer } from '../src/features/tickets/services/ticket-api.types';
import * as ticketService from '../src/features/tickets/services/ticket-service';
import {
  ticketOffer,
  ticketOfferBody,
  ticketOrder,
  ticketSession,
} from './__mocks__/data/tickets';

jest.mock('../src/features/tickets/services/ticket-service', () => ({
  getTicketOfferApi: jest.fn(),
  createTicketOrderApi: jest.fn(),
  listTicketOrdersApi: jest.fn(),
  getTicketOrderApi: jest.fn(),
  cancelTicketOrderApi: jest.fn(),
  startTicketCheckoutApi: jest.fn(),
}));

jest.setTimeout(20000);

const service = ticketService as jest.Mocked<typeof ticketService>;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const RETURN_URL =
  'https://api.test/api/commerce/payments/sepay/return/success?order=VE1';

let tree: ReactTestRenderer.ReactTestRenderer;

async function render(element: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={client}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
}

const all = (props: object) => tree.root.findAllByProps(props);
const has = (testID: string) => all({ testID }).length > 0;
const text = () => JSON.stringify(tree.toJSON());

async function press(testID: string) {
  await act(async () => all({ testID })[0].props.onPress());
}

async function pressLabel(label: string) {
  await act(async () => all({ label })[0].props.onPress());
}

/** Picks A2 and A3 in the VIP zone and confirms. */
async function placeVipOrder() {
  await press('ticket-seat-A3');
  await press('ticket-seat-A2');
  await pressLabel('Tiếp tục · 900.000₫');
  await pressLabel('Giữ chỗ và thanh toán · 910.000₫');
}

async function returnFromSepay() {
  await act(async () =>
    all({ testID: 'ticket-payment-webview' })[0].props.onNavigationStateChange({
      url: RETURN_URL,
    }),
  );
}

beforeAll(() => notifyManager.setScheduler(fn => fn()));

beforeEach(() => {
  jest.clearAllMocks();
  service.getTicketOfferApi.mockResolvedValue(ticketOffer());
  service.createTicketOrderApi.mockResolvedValue(
    ticketOrder('PENDING_PAYMENT'),
  );
  service.startTicketCheckoutApi.mockResolvedValue('<html>sepay</html>');
  service.listTicketOrdersApi.mockResolvedValue([]);
});

afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
});

describe('ticket data', () => {
  it('shows session times in Vietnam time and rejects malformed data', () => {
    expect(ticketSession()).toMatchObject({
      date: '26/12',
      fullDate: '26/12/2026',
      dayOfWeek: 'THỨ BẢY',
      startTime: '19:30',
      openTime: '18:45',
    });
    expect(() => parseTicketOffer({ items: [] })).toThrow('Malformed');
    expect(() => parseTicketOffer(ticketOfferBody({ code: 'X' }))).toThrow(
      'unknown code',
    );
  });

  it('marks taken and selected seats from the server list', () => {
    const [rowA, rowB] = buildSeatRows(ticketSession().zones[0], ['A2']);
    expect(rowA.left.map(seat => seat.state)).toEqual([
      'sold',
      'selected',
      'free',
      'free',
    ]);
    expect(rowB.right[3]).toMatchObject({ id: 'B8', state: 'sold' });
  });

  it('labels the four stands, including one that is not on sale', () => {
    const labels = Object.fromEntries(
      buildZoneAvailability(ticketSession(), 'vip').map(item => [
        item.zone.id,
        item.stateLabel,
      ]),
    );
    expect(labels).toEqual({
      vip: 'CÒN 14',
      a: 'KHÔNG BÁN',
      b: 'HẾT VÉ',
      c: 'TỰ DO',
    });
    expect(resolveZone(ticketSession(), 'b').id).toBe('vip');
    expect(priceFrom(ticketSession())).toBe(150000);
  });

  it('prices tickets, sorts seats and summarises sessions for Home', () => {
    expect(computePricing(450000, 5000, 2).total).toBe(910000);
    expect(sortSeats(['B2', 'A10', 'A2'])).toEqual(['A2', 'A10', 'B2']);
    expect(buildTicketHighlights(ticketOffer())[0].zones).toEqual([
      { name: 'VIP sát thảm', left: 14, total: 16, percent: 88, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 120,
        total: 240,
        percent: 50,
        isLow: false,
      },
    ]);
  });

  it('encodes each ticket code into its own QR', () => {
    const qr = buildQrPath('VJ-ABCDEFGH23456781');
    expect(qr.size).toBeGreaterThanOrEqual(21);
    expect(qr.path).not.toBe(buildQrPath('VJ-ABCDEFGH23456782').path);
  });
});

describe('TicketPurchaseScreen', () => {
  it('opens on the session chosen on Home', async () => {
    await render(
      <TicketPurchaseScreen initialSessionId={2} onBack={jest.fn()} />,
    );
    expect(
      all({ testID: 'ticket-session-1' })[0].props.accessibilityState.selected,
    ).toBe(true);
  });

  it('refuses taken seats, sold-out stands and a fifth seat', async () => {
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    const notice = () =>
      all({ testID: 'ticket-notice' })[0].findByProps({ visible: true }).props
        .message;
    await press('ticket-seat-A1');
    expect(notice()).toBe('Ghế A1 đã có người mua');
    await press('ticket-zone-b');
    expect(notice()).toBe('Khán đài B đã hết vé buổi này');
    for (const seat of ['A2', 'A3', 'A4', 'A5', 'A6']) {
      await press(`ticket-seat-${seat}`);
    }
    expect(notice()).toBe('Mỗi lần mua tối đa 4 vé');
    expect(all({ children: '4 vé' }).length).toBeGreaterThan(0);
  });

  it('holds seats, pays through SePay and shows the QR once the server says PAID', async () => {
    service.getTicketOrderApi.mockResolvedValue(ticketOrder('PAID'));
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    await placeVipOrder();

    expect(service.createTicketOrderApi).toHaveBeenCalledWith(
      { zoneId: 11, seats: ['A2', 'A3'] },
      expect.stringMatching(/^[\w-]{8,64}$/),
    );
    expect(has('ticket-pass')).toBe(false);
    await returnFromSepay();
    expect(has('ticket-pass')).toBe(true);
    expect(has('ticket-qr')).toBe(true);
    expect(text()).toContain('VJ-ABCDEFGH23456781');
    await press('ticket-pass-seat-1');
    expect(text()).toContain('VJ-ABCDEFGH23456782');
  });

  it('does not show a ticket when the return page says success but no money arrived', async () => {
    service.getTicketOrderApi.mockResolvedValue(ticketOrder('PENDING_PAYMENT'));
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    await placeVipOrder();
    jest.useFakeTimers();
    await returnFromSepay();
    expect(has('ticket-confirming')).toBe(true);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(31_000);
    });
    expect(has('ticket-result')).toBe(true);
    expect(has('ticket-pass')).toBe(false);
    expect(text()).toContain('Chưa nhận được thanh toán');

    service.cancelTicketOrderApi.mockResolvedValue(ticketOrder('CANCELLED'));
    await pressLabel('Hủy giữ chỗ');
    expect(text()).toContain('Đơn vé đã hủy');
    await pressLabel('Đóng');
    expect(has('ticket-seat-map')).toBe(true);
  });

  it('retries a failed request with the same key, and a new choice with a new key', async () => {
    const offline = Object.assign(new Error('offline'), {
      name: 'NetworkError',
    });
    service.createTicketOrderApi.mockRejectedValue(offline);
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    await placeVipOrder();
    expect(text()).toContain('Không có kết nối mạng');
    await pressLabel('Giữ chỗ và thanh toán · 910.000₫');
    await press('ticket-seat-A3');
    await pressLabel('Giữ chỗ và thanh toán · 455.000₫');
    const keys = service.createTicketOrderApi.mock.calls.map(call => call[1]);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('drops a seat someone else just took and reloads the map', async () => {
    service.createTicketOrderApi.mockRejectedValue(new Error('SEAT_TAKEN'));
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    service.getTicketOfferApi.mockResolvedValue(
      ticketOffer({ taken_seats: ['A1', 'A2'] }),
    );
    await placeVipOrder();
    expect(text()).toContain('Ghế vừa có người giữ');
    expect(all({ children: '1 vé' }).length).toBeGreaterThan(0);
  });

  it('sends a fan with an unpaid order to My Tickets', async () => {
    service.createTicketOrderApi.mockRejectedValue(
      new Error('TICKET_ORDER_PENDING'),
    );
    const onOpenMyTickets = jest.fn();
    await render(
      <TicketPurchaseScreen
        onBack={jest.fn()}
        onOpenMyTickets={onOpenMyTickets}
      />,
    );
    await placeVipOrder();
    await pressLabel('Mở vé của tôi');
    expect(onOpenMyTickets).toHaveBeenCalledTimes(1);
  });

  it('buys general admission by quantity', async () => {
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    await press('ticket-zone-c');
    await pressLabel('Tiếp tục · 300.000₫');
    await pressLabel('Giữ chỗ và thanh toán · 310.000₫');
    expect(service.createTicketOrderApi.mock.calls[0][0]).toEqual({
      zoneId: 13,
      quantity: 2,
    });
  });

  it('explains when nothing is on sale or loading failed', async () => {
    service.getTicketOfferApi.mockResolvedValue({
      serviceFee: 5000,
      sessions: [],
    });
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    expect(text()).toContain('chưa có buổi nào mở bán');
    act(() => tree.unmount());

    service.getTicketOfferApi.mockRejectedValue(new Error('HTTP 500'));
    await render(<TicketPurchaseScreen onBack={jest.fn()} />);
    expect(text()).toContain('Không tải được thông tin vé');
  });
});

describe('MyTicketsScreen', () => {
  it('invites a fan without tickets to buy one', async () => {
    const onBuyTicket = jest.fn();
    await render(
      <MyTicketsScreen onBack={jest.fn()} onBuyTicket={onBuyTicket} />,
    );
    expect(has('my-tickets-empty')).toBe(true);
    await pressLabel('Mua vé');
    expect(onBuyTicket).toHaveBeenCalledTimes(1);
  });

  it('shows paid tickets and refunds, hides cancelled orders', async () => {
    service.listTicketOrdersApi.mockResolvedValue([
      ticketOrder('PAID'),
      ticketOrder('REFUND_PENDING', { code: 'VE2', cancel_reason: 'Hoãn' }),
      ticketOrder('CANCELLED', { code: 'VE3' }),
    ]);
    await render(<MyTicketsScreen onBack={jest.fn()} />);
    expect(has('ticket-qr')).toBe(true);
    expect(has('my-tickets-refund-VE2')).toBe(true);
    expect(has('my-tickets-refund-VE3')).toBe(false);
  });

  it('continues or cancels the unpaid order', async () => {
    service.listTicketOrdersApi.mockResolvedValue([
      ticketOrder('PENDING_PAYMENT'),
    ]);
    service.cancelTicketOrderApi.mockResolvedValue(ticketOrder('CANCELLED'));
    await render(<MyTicketsScreen onBack={jest.fn()} />);
    expect(has('ticket-qr')).toBe(false);
    await pressLabel('Thanh toán tiếp');
    expect(has('ticket-payment-webview')).toBe(true);
    await act(async () =>
      all({ title: 'Thanh toán vé' })[0].props.onBackPress(),
    );

    service.listTicketOrdersApi.mockResolvedValue([]);
    await pressLabel('Hủy giữ chỗ');
    expect(service.cancelTicketOrderApi.mock.calls[0][0]).toBe(
      'VE261222ABCDEFGH',
    );
    expect(has('my-tickets-empty')).toBe(true);
  });
});
