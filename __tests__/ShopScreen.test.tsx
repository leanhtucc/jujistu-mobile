import { ShopScreen } from '@jujistu/features/shop';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  filterProducts,
  formatVnd,
} from '../src/features/shop/data/shop-selectors';
import {
  parseCart,
  parseProductPage,
} from '../src/features/shop/services/shop-api.types';
import * as shopService from '../src/features/shop/services/shop-service';

jest.mock('../src/features/shop/services/shop-service', () => ({
  listProductsApi: jest.fn(),
  getCartApi: jest.fn(),
  setCartItemApi: jest.fn(),
}));

jest.setTimeout(20000);

const service = shopService as jest.Mocked<typeof shopService>;

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const PRODUCT_WIRE = {
  items: [
    {
      id: 5,
      name: 'Võ phục Jujitsu trắng',
      description: 'Cotton dày, form rộng.',
      image_url: null,
      default_price: 450000,
      display_price: 520000,
      option_label: 'Size',
      tag: 'HOT',
      variants: [
        { id: 9, name: 'S', price: 450000, stock: 10, in_stock: true },
        { id: 10, name: 'M', price: 450000, stock: 0, in_stock: false },
        { id: 11, name: 'L', price: 470000, stock: 5, in_stock: true },
      ],
    },
    {
      id: 6,
      name: 'Đai tím',
      description: '',
      image_url: null,
      default_price: 120000,
      display_price: null,
      option_label: '',
      tag: null,
      variants: [
        { id: 20, name: 'Một cỡ', price: 120000, stock: 3, in_stock: true },
      ],
    },
  ],
  total: 2,
  page: 1,
  limit: 100,
};

function cartWire(lines: { id: number; q: number; available?: boolean }[]) {
  const items = lines.map(line => ({
    variant_id: line.id,
    product_id: 5,
    product_name: 'Võ phục Jujitsu trắng',
    variant_name: 'S',
    image_url: null,
    price: 450000,
    stock: 10,
    quantity: line.q,
    line_total: 450000 * line.q,
    available: line.available ?? true,
  }));
  const itemsTotal = items.reduce((sum, item) => sum + item.line_total, 0);
  return {
    items,
    items_total: itemsTotal,
    shipping_fee: items.length > 0 ? 30000 : 0,
    total: itemsTotal + (items.length > 0 ? 30000 : 0),
  };
}

let tree: ReactTestRenderer.ReactTestRenderer;
let mounted = false;

async function renderShop(onCheckout?: () => void) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  mounted = true;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={metrics}>
          <ShopScreen onCheckout={onCheckout} />
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
}

function has(testID: string) {
  return tree.root.findAllByProps({ testID }).length > 0;
}

async function press(testID: string) {
  await act(async () => {
    await tree.root.findAllByProps({ testID })[0].props.onPress();
  });
}

function badge() {
  const nodes = tree.root.findAllByProps({ testID: 'shop-cart-badge' });
  return nodes.length > 0 ? nodes[0].findByType(Text).props.children : null;
}

function pressLabel(label: string) {
  return act(async () => {
    await tree.root
      .findAllByProps({ accessibilityLabel: label })[0]
      .props.onPress();
  });
}

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

beforeEach(() => {
  jest.clearAllMocks();
  service.listProductsApi.mockResolvedValue(parseProductPage(PRODUCT_WIRE));
  service.getCartApi.mockResolvedValue(parseCart(cartWire([])));
  service.setCartItemApi.mockImplementation(async (variantId, quantity) =>
    parseCart(cartWire(quantity > 0 ? [{ id: variantId, q: quantity }] : [])),
  );
});

afterEach(() => {
  if (mounted) {
    act(() => tree.unmount());
    mounted = false;
  }
});

describe('commerce parsing', () => {
  it('maps products, keeping a strike price only when it is higher', () => {
    const [gi, belt] = parseProductPage(PRODUCT_WIRE).items;
    expect(gi).toMatchObject({
      id: '5',
      price: 450000,
      oldPrice: 520000,
      tag: 'HOT',
      optionLabel: 'Size',
    });
    expect(gi.variants.map(v => v.inStock)).toEqual([true, false, true]);
    expect(belt.oldPrice).toBeUndefined();
    expect(belt.tag).toBeUndefined();
  });

  it('maps the cart and rejects a malformed body', () => {
    const cart = parseCart(cartWire([{ id: 9, q: 2 }]));
    expect(cart).toMatchObject({
      itemsTotal: 900000,
      shippingFee: 30000,
      total: 930000,
    });
    expect(cart.lines[0]).toMatchObject({
      variantId: 9,
      quantity: 2,
      available: true,
    });
    expect(() => parseCart({ items: 'x' })).toThrow('Malformed cart');
    expect(() => parseProductPage(null)).toThrow('Malformed product list');
  });
});

describe('shop selectors', () => {
  it('formats prices in dong', () => {
    expect(formatVnd(2450000)).toBe('2.450.000₫');
  });

  it('filters by tag and diacritic-free search', () => {
    const { items } = parseProductPage(PRODUCT_WIRE);
    expect(filterProducts(items, 'HOT', '').map(p => p.id)).toEqual(['5']);
    expect(filterProducts(items, 'ALL', 'dai tim').map(p => p.id)).toEqual([
      '6',
    ]);
    expect(filterProducts(items, 'NEW', '')).toEqual([]);
  });
});

describe('ShopScreen on the commerce API', () => {
  it('loads the catalogue and the cart', async () => {
    await renderShop();
    expect(has('shop-product-5')).toBe(true);
    expect(has('shop-product-6')).toBe(true);
    expect(service.listProductsApi).toHaveBeenCalledTimes(1);
    expect(service.getCartApi).toHaveBeenCalledTimes(1);
    expect(badge()).toBeNull();
  });

  it('offers a retry when the catalogue fails', async () => {
    service.listProductsApi.mockRejectedValueOnce(new Error('boom'));
    await renderShop();
    expect(has('shop-error')).toBe(true);
    await act(async () => {
      tree.root.findByProps({ children: 'Thử lại' }).props.onPress();
    });
    expect(has('shop-product-5')).toBe(true);
  });

  it('filters by tag and shows the empty state for an unmatched search', async () => {
    await renderShop();
    await press('shop-tag-HOT');
    expect(has('shop-product-5')).toBe(true);
    expect(has('shop-product-6')).toBe(false);
    await press('shop-tag-ALL');
    act(() => {
      tree.root
        .findByProps({ accessibilityLabel: 'Tìm sản phẩm' })
        .props.onChangeText('zzz');
    });
    expect(has('shop-empty')).toBe(true);
  });

  it('adds a single-variant product straight to the server cart', async () => {
    await renderShop();
    await pressLabel('Thêm Đai tím vào giỏ');
    expect(service.setCartItemApi).toHaveBeenCalledWith(20, 1);
    expect(badge()).toBe(1);
  });

  it('opens the sheet for a multi-variant product and blocks the sold-out one', async () => {
    await renderShop();
    await pressLabel('Thêm Võ phục Jujitsu trắng vào giỏ');
    expect(has('shop-product-sheet')).toBe(true);
    const soldOut = tree.root.findAllByProps({ testID: 'shop-variant-10' })[0];
    expect(soldOut.props.onPress).toBeUndefined();

    await press('shop-variant-11');
    await act(async () => {
      tree.root
        .findByProps({ testID: 'shop-sheet-quantity' })
        .props.onIncrement();
    });
    await act(async () => {
      tree.root
        .findAll(node => node.props.label === 'Thêm vào giỏ · 940.000₫')[0]
        .props.onPress();
    });
    expect(service.setCartItemApi).toHaveBeenCalledWith(11, 2);
  });

  it('sets absolute quantities from the cart sheet and shows server totals', async () => {
    service.getCartApi.mockResolvedValue(
      parseCart(cartWire([{ id: 9, q: 2 }])),
    );
    await renderShop();
    expect(badge()).toBe(2);
    await act(async () => {
      tree.root
        .findAllByProps({ accessibilityLabel: 'Giỏ hàng, 2 món' })[0]
        .props.onPress();
    });
    expect(
      tree.root.findByProps({ testID: 'shop-cart-total' }).props.children,
    ).toBe('930.000₫');
    await act(async () => {
      tree.root.findByProps({ testID: 'shop-cart-qty-9' }).props.onDecrement();
    });
    expect(service.setCartItemApi).toHaveBeenCalledWith(9, 1);
  });

  it('shows the backend error as Vietnamese copy and keeps the cart', async () => {
    service.setCartItemApi.mockRejectedValueOnce(new Error('OUT_OF_STOCK'));
    await renderShop();
    await pressLabel('Thêm Đai tím vào giỏ');
    expect(
      tree.root.findByProps({ testID: 'shop-toast' }).findAllByProps({
        message: 'Không đủ hàng trong kho',
      }).length,
    ).toBeGreaterThan(0);
    expect(badge()).toBeNull();
  });

  it('blocks checkout while a line is unavailable', async () => {
    service.getCartApi.mockResolvedValue(
      parseCart(cartWire([{ id: 9, q: 1, available: false }])),
    );
    const onCheckout = jest.fn();
    await renderShop(onCheckout);
    await pressLabel('Giỏ hàng, 0 món');
    const button = tree.root.findAll(
      node =>
        typeof node.props.label === 'string' &&
        node.props.label.startsWith('Thanh toán'),
    )[0];
    expect(button.props.disabled).toBe(true);
  });
});
