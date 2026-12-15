import {
  ShopCheckoutScreen,
  ShopOrderDetailScreen,
  ShopOrdersScreen,
} from '@jujistu/features/shop';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  parseOrder,
  parseOrderPage,
} from '../src/features/shop/services/shop-api.types';
import * as shopService from '../src/features/shop/services/shop-service';

jest.mock('../src/features/shop/services/shop-service', () => ({
  getCartApi: jest.fn(),
  listOrdersApi: jest.fn(),
  getOrderApi: jest.fn(),
  cancelOrderApi: jest.fn(),
  completeOrderApi: jest.fn(),
  startCheckoutApi: jest.fn(),
  createOrderApi: jest.fn(),
}));

jest.setTimeout(20000);

const service = shopService as jest.Mocked<typeof shopService>;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const wire = (status: string, code = 'DH1') => ({
  code,
  status,
  items: [
    {
      variant_id: 9,
      product_name: 'Võ phục',
      variant_name: 'S',
      unit_price: 450000,
      quantity: 2,
      line_total: 900000,
    },
  ],
  items_total: 900000,
  shipping_fee: 30000,
  total: 930000,
  delivery_info: {
    full_name: 'An',
    phone: '0912345678',
    address: '12 Lý Thường Kiệt',
  },
  shipping_note: null,
  expires_at: '2099-01-01T00:00:00.000Z',
  cancel_reason: null,
  created_at: '2026-12-08T12:11:32.649Z',
});
const order = (status: string) => parseOrder(wire(status));

let tree: ReactTestRenderer.ReactTestRenderer;

async function render(element: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
}

function collect(node: unknown): string {
  if (typeof node === 'string') {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map(collect).join(' ');
  }
  if (node && typeof node === 'object' && 'children' in node) {
    return collect((node as { children: unknown }).children);
  }
  return '';
}
const text = () => collect(tree.toJSON());
const has = (testID: string) => tree.root.findAllByProps({ testID }).length > 0;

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
});

afterEach(() => {
  if (tree) {
    act(() => tree.unmount());
  }
});

describe('order parsing', () => {
  it('parses a page and rejects a malformed order', () => {
    const page = parseOrderPage({
      items: [wire('PAID')],
      total: 1,
      page: 1,
      limit: 20,
    });
    expect(page.items[0].delivery.fullName).toBe('An');
    expect(page.items[0].items[0].lineTotal).toBe(900000);
    expect(() => parseOrder({ ...wire('PAID'), items: undefined })).toThrow();
  });
});

describe('ShopOrdersScreen', () => {
  it('lists orders with their status and opens one', async () => {
    service.listOrdersApi.mockResolvedValue(
      parseOrderPage({
        items: [wire('SHIPPING', 'DH7')],
        total: 1,
        page: 1,
        limit: 20,
      }),
    );
    const onOpenOrder = jest.fn();
    await render(
      <ShopOrdersScreen onBack={jest.fn()} onOpenOrder={onOpenOrder} />,
    );
    expect(text()).toContain('Đang giao');
    await act(async () => {
      tree.root.findByProps({ testID: 'shop-order-DH7' }).props.onPress();
    });
    expect(onOpenOrder).toHaveBeenCalledWith('DH7');
  });

  it('shows an empty state', async () => {
    service.listOrdersApi.mockResolvedValue(
      parseOrderPage({ items: [], total: 0, page: 1, limit: 20 }),
    );
    await render(
      <ShopOrdersScreen onBack={jest.fn()} onOpenOrder={jest.fn()} />,
    );
    expect(has('shop-orders-empty')).toBe(true);
  });
});

describe('ShopOrderDetailScreen', () => {
  const detail = (onPay = jest.fn()) =>
    render(
      <ShopOrderDetailScreen
        code="DH1"
        onBack={jest.fn()}
        onPay={onPay}
        onShop={jest.fn()}
      />,
    );

  it('pays or cancels an unpaid order', async () => {
    service.getOrderApi.mockResolvedValue(order('PENDING_PAYMENT'));
    service.cancelOrderApi.mockResolvedValue(order('CANCELLED'));
    const onPay = jest.fn();
    await detail(onPay);
    expect(text()).toContain('Chờ thanh toán');
    await pressByLabel('Thanh toán');
    expect(onPay).toHaveBeenCalledWith('DH1');
    await pressByLabel('Hủy đơn');
    expect(service.cancelOrderApi).toHaveBeenCalledWith('DH1');
    expect(text()).toContain('Đã hủy');
  });

  it('confirms receipt of a delivered order', async () => {
    service.getOrderApi.mockResolvedValue(order('DELIVERED'));
    service.completeOrderApi.mockResolvedValue(order('COMPLETED'));
    await detail();
    await pressByLabel('Đã nhận hàng');
    expect(service.completeOrderApi).toHaveBeenCalledWith('DH1');
    expect(text()).toContain('Hoàn tất');
  });

  it('shows a Vietnamese error when the action is refused', async () => {
    service.getOrderApi.mockResolvedValue(order('PENDING_PAYMENT'));
    service.cancelOrderApi.mockRejectedValue(new Error('ORDER_STATUS_INVALID'));
    await detail();
    await pressByLabel('Hủy đơn');
    expect(text()).toContain('Đơn đã đổi trạng thái');
  });
});

describe('paying an existing order', () => {
  it('opens payment without creating a new order', async () => {
    service.getCartApi.mockResolvedValue({
      lines: [],
      itemsTotal: 0,
      shippingFee: 0,
      total: 0,
    });
    service.getOrderApi.mockResolvedValue(order('PENDING_PAYMENT'));
    service.startCheckoutApi.mockResolvedValue('<html>sepay</html>');
    await render(<ShopCheckoutScreen onBack={jest.fn()} orderCode="DH1" />);
    expect(service.createOrderApi).not.toHaveBeenCalled();
    expect(service.startCheckoutApi).toHaveBeenCalledWith('DH1');
    expect(has('shop-payment-webview')).toBe(true);
  });
});
