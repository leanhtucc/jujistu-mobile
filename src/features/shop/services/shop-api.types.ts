/**
 * Commerce wire format (snake_case) and its mapping to shop models.
 * Flow: shop-service -> apiRequest -> parse* here -> shop types.
 * Responsibility: boundary validation. Not here: HTTP calls.
 */
import type {
  Cart,
  CartLine,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  ShopTag,
} from '../types/shop.types';

export type ProductListPage = {
  readonly items: readonly Product[];
  readonly total: number;
};

const TAGS: readonly string[] = ['HOT', 'POPULAR', 'NEW'];

function record(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected an object.`);
  }
  return value as Record<string, unknown>;
}

function list(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected a list.`);
  }
  return value;
}

function num(data: Record<string, unknown>, key: string, what: string) {
  const value = data[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Malformed ${what}: ${key} is not a number.`);
  }
  return value;
}

function str(data: Record<string, unknown>, key: string, what: string) {
  const value = data[key];
  if (typeof value !== 'string') {
    throw new Error(`Malformed ${what}: ${key} is not a string.`);
  }
  return value;
}

function parseVariant(value: unknown): ProductVariant {
  const data = record(value, 'variant');
  const stock = num(data, 'stock', 'variant');
  return {
    id: num(data, 'id', 'variant'),
    name: str(data, 'name', 'variant'),
    price: num(data, 'price', 'variant'),
    stock,
    inStock: data.in_stock === true && stock > 0,
  };
}

function parseProduct(value: unknown): Product {
  const data = record(value, 'product');
  const price = num(data, 'default_price', 'product');
  const display = data.display_price;
  const tag = typeof data.tag === 'string' && TAGS.includes(data.tag);
  return {
    id: String(num(data, 'id', 'product')),
    name: str(data, 'name', 'product'),
    subtitle: typeof data.description === 'string' ? data.description : '',
    price,
    oldPrice:
      typeof display === 'number' && display > price ? display : undefined,
    tag: tag ? (data.tag as ShopTag) : undefined,
    optionLabel: typeof data.option_label === 'string' ? data.option_label : '',
    variants: list(data.variants, 'product').map(parseVariant),
    imageUrl: typeof data.image_url === 'string' ? data.image_url : null,
  };
}

/** Parses GET /public/products; sold-out variants stay so the sheet can grey them out. */
export function parseProductPage(value: unknown): ProductListPage {
  const data = record(value, 'product list');
  return {
    items: list(data.items, 'product list').map(parseProduct),
    total: num(data, 'total', 'product list'),
  };
}

function parseCartLine(value: unknown): CartLine {
  const data = record(value, 'cart line');
  return {
    variantId: num(data, 'variant_id', 'cart line'),
    productName: str(data, 'product_name', 'cart line'),
    variantName: str(data, 'variant_name', 'cart line'),
    imageUrl: typeof data.image_url === 'string' ? data.image_url : null,
    price: num(data, 'price', 'cart line'),
    stock: num(data, 'stock', 'cart line'),
    quantity: num(data, 'quantity', 'cart line'),
    lineTotal: num(data, 'line_total', 'cart line'),
    available: data.available === true,
  };
}

/** Parses every cart route: they all return the whole cart. */
export function parseCart(value: unknown): Cart {
  const data = record(value, 'cart');
  return {
    lines: list(data.items, 'cart').map(parseCartLine),
    itemsTotal: num(data, 'items_total', 'cart'),
    shippingFee: num(data, 'shipping_fee', 'cart'),
    total: num(data, 'total', 'cart'),
  };
}

const STATUSES: readonly string[] = [
  'PENDING_PAYMENT',
  'PAID',
  'APPROVED',
  'SHIPPING',
  'DELIVERED',
  'COMPLETED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
];

/** Parses an order; an unknown status is rejected so the UI never shows a made-up state. */
export function parseOrder(value: unknown): Order {
  const data = record(value, 'order');
  const status = str(data, 'status', 'order');
  if (!STATUSES.includes(status)) {
    throw new Error('Malformed order: unknown status.');
  }
  return {
    code: str(data, 'code', 'order'),
    status: status as OrderStatus,
    total: num(data, 'total', 'order'),
    expiresAt: str(data, 'expires_at', 'order'),
    cancelReason:
      typeof data.cancel_reason === 'string' ? data.cancel_reason : null,
  };
}

/** Parses POST /checkout; only the self-submitting HTML page is used. */
export function parseCheckoutHtml(value: unknown): string {
  return str(record(value, 'checkout'), 'html', 'checkout');
}
