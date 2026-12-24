import { ShopCheckoutScreen } from '@jujistu/features/shop';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  parseCart,
  parseOrder,
} from '../src/features/shop/services/shop-api.types';
import * as shopService from '../src/features/shop/services/shop-service';

jest.mock('../src/features/shop/services/shop-service', () => ({
  getCartApi: jest.fn(),
  createOrderApi: jest.fn(),
  startCheckoutApi: jest.fn(),
  getOrderApi: jest.fn(),
  cancelOrderApi: jest.fn(),
  listOrdersApi: jest.fn(),
}));

jest.setTimeout(20000);

const service = shopService as jest.Mocked<typeof shopService>;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const order = (status: string, extra: object = {}) =>
  parseOrder({
    code: 'DH1',
    status,
    items: [],
    items_total: 900000,
    shipping_fee: 30000,
    total: 930000,
    delivery_info: {
      full_name: 'A',
      phone: '0912345678',
      address: 'Hà Nội',
    },
    created_at: '2026-12-08T12:11:32.649Z',
    expires_at: '2026-12-08T12:26:26.183Z',
    ...extra,
  });

let tree: ReactTestRenderer.ReactTestRenderer;
const onBack = jest.fn();

async function renderScreen(
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={metrics}>
          <ShopCheckoutScreen
            defaultName="An"
            defaultPhone="0912345678"
            onBack={onBack}
          />
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
}

const has = (testID: string) => tree.root.findAllByProps({ testID }).length > 0;

const orderPage = (...items: ReturnType<typeof order>[]) => ({
  items,
  total: items.length,
  page: 1,
  limit: 1,
});

const lastDelivery = {
  full_name: 'Bình',
  phone: '0987654321',
  address: '5 Hàng Bài',
  note: 'Gọi trước',
};

const field = (label: string): string =>
  tree.root.findByProps({ accessibilityLabel: label }).props.value;

function fillAddress(value = '12 Lý Thường Kiệt') {
  act(() => {
    tree.root
      .findByProps({ accessibilityLabel: 'Địa chỉ giao hàng' })
      .props.onChangeText(value);
  });
}

async function pressByLabel(label: string) {
  await act(async () => {
    await tree.root.findAll(n => n.props.label === label)[0].props.onPress();
  });
}

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

beforeEach(() => {
  jest.clearAllMocks();
  service.getCartApi.mockResolvedValue(
    parseCart({
      items: [
        {
          variant_id: 9,
          product_name: 'Gi',
          variant_name: 'S',
          price: 450000,
          stock: 10,
          quantity: 2,
          line_total: 900000,
          available: true,
        },
      ],
      items_total: 900000,
      shipping_fee: 30000,
      total: 930000,
    }),
  );
  service.createOrderApi.mockResolvedValue(order('PENDING_PAYMENT'));
  service.startCheckoutApi.mockResolvedValue('<html>sepay</html>');
  service.listOrdersApi.mockResolvedValue(orderPage());
});

afterEach(() => {
  act(() => tree.unmount());
});

describe('ShopCheckoutScreen', () => {
  it('fills the form from the last order, but not its note', async () => {
    service.listOrdersApi.mockResolvedValue(
      orderPage(order('PAID', { delivery_info: lastDelivery })),
    );
    await renderScreen();

    expect(field('Họ và tên người nhận')).toBe('Bình');
    expect(field('Số điện thoại người nhận')).toBe('0987654321');
    expect(field('Địa chỉ giao hàng')).toBe('5 Hàng Bài');
    expect(field('Ghi chú (không bắt buộc)')).toBe('');

    await pressByLabel('Đặt hàng · 930.000₫');
    expect(service.createOrderApi).toHaveBeenCalledWith(
      {
        fullName: 'Bình',
        phone: '0987654321',
        address: '5 Hàng Bài',
        note: '',
      },
      expect.any(String),
    );
  });

  it('uses the profile when there is no past order or it fails to load', async () => {
    service.listOrdersApi.mockRejectedValue(new Error('offline'));
    await renderScreen();
    expect(field('Họ và tên người nhận')).toBe('An');
    expect(field('Số điện thoại người nhận')).toBe('0912345678');
    expect(field('Địa chỉ giao hàng')).toBe('');
  });

  it('keeps what the user typed, even cleared, when the last order arrives late', async () => {
    let resolve: (page: ReturnType<typeof orderPage>) => void = () => undefined;
    service.listOrdersApi.mockReturnValue(
      new Promise(done => {
        resolve = done;
      }),
    );
    await renderScreen();
    fillAddress('Địa chỉ mới');
    act(() => {
      tree.root
        .findByProps({ accessibilityLabel: 'Số điện thoại người nhận' })
        .props.onChangeText('');
    });
    await act(async () =>
      resolve(orderPage(order('PAID', { delivery_info: lastDelivery }))),
    );

    expect(field('Địa chỉ giao hàng')).toBe('Địa chỉ mới');
    expect(field('Số điện thoại người nhận')).toBe('');
    expect(field('Họ và tên người nhận')).toBe('Bình');
  });

  it('never shows the previous account delivery after the screen closed', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    service.listOrdersApi.mockResolvedValue(
      orderPage(order('PAID', { delivery_info: lastDelivery })),
    );
    await renderScreen(queryClient);
    expect(field('Địa chỉ giao hàng')).toBe('5 Hàng Bài');
    await act(async () => tree.unmount());
    await new Promise<void>(done => setTimeout(done, 0));

    service.listOrdersApi.mockReturnValue(new Promise(() => undefined));
    await renderScreen(queryClient);
    expect(field('Địa chỉ giao hàng')).toBe('');
  });

  it('rejects a bad phone or empty address before calling the API', async () => {
    await renderScreen();
    await pressByLabel('Đặt hàng · 930.000₫');
    expect(service.createOrderApi).not.toHaveBeenCalled();

    fillAddress();
    act(() => {
      tree.root
        .findByProps({ accessibilityLabel: 'Số điện thoại người nhận' })
        .props.onChangeText('12ab');
    });
    await pressByLabel('Đặt hàng · 930.000₫');
    expect(service.createOrderApi).not.toHaveBeenCalled();
    expect(JSON.stringify(tree.toJSON())).toContain(
      'Số điện thoại không hợp lệ',
    );
  });

  it('creates the order with an idempotency key and opens the payment page', async () => {
    await renderScreen();
    fillAddress();
    await pressByLabel('Đặt hàng · 930.000₫');

    expect(service.createOrderApi).toHaveBeenCalledWith(
      {
        fullName: 'An',
        phone: '0912345678',
        address: '12 Lý Thường Kiệt',
        note: '',
      },
      expect.stringMatching(/^ord-[a-z0-9-]{8,60}$/),
    );
    expect(service.startCheckoutApi).toHaveBeenCalledWith('DH1');
    expect(
      tree.root.findByProps({ testID: 'shop-payment-webview' }).props.source,
    ).toEqual({
      html: '<html>sepay</html>',
    });
  });

  it('polls after the return page and shows success once PAID', async () => {
    service.getOrderApi
      .mockResolvedValueOnce(order('PENDING_PAYMENT'))
      .mockResolvedValueOnce(order('PAID'));
    await renderScreen();
    fillAddress();
    await pressByLabel('Đặt hàng · 930.000₫');

    jest.useFakeTimers();
    const webview = tree.root.findByProps({ testID: 'shop-payment-webview' });
    expect(
      webview.props.onShouldStartLoadWithRequest({
        url: 'https://pay.example/x',
      }),
    ).toBe(true);
    await act(async () => {
      expect(
        webview.props.onShouldStartLoadWithRequest({
          url: 'https://api/api/commerce/payments/sepay/return/success?order=DH1',
        }),
      ).toBe(false);
    });
    expect(has('shop-confirming')).toBe(true);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2100);
    });
    jest.useRealTimers();

    expect(service.getOrderApi).toHaveBeenCalledTimes(2);
    expect(has('shop-result')).toBe(true);
    expect(JSON.stringify(tree.toJSON())).toContain('Thanh toán thành công');
  });

  it('retries only the payment, not the order, when opening it failed', async () => {
    service.startCheckoutApi.mockRejectedValueOnce(
      new Error('ORDER_PAYMENT_EXPIRED'),
    );
    await renderScreen();
    fillAddress();
    await pressByLabel('Đặt hàng · 930.000₫');
    expect(JSON.stringify(tree.toJSON())).toContain(
      'Đơn đã quá hạn thanh toán',
    );

    await pressByLabel('Đặt hàng · 930.000₫');
    expect(service.createOrderApi).toHaveBeenCalledTimes(1);
    expect(service.startCheckoutApi).toHaveBeenCalledTimes(2);
  });
});
