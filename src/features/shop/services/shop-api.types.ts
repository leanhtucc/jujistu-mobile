/**
 * Định dạng dữ liệu commerce từ API (snake_case) và việc map sang model của shop.
 * Luồng: shop-service -> apiRequest -> parse* (file này) -> shop types.
 * Chỉ kiểm tra dữ liệu ở biên; không gọi HTTP ở đây.
 */
import type {
  ICart,
  IDeliveryInfo,
  IOrderItem,
  ICartLine,
  IOrder,
  TOrderStatus,
  IProduct,
  IProductVariant,
  TShopTag,
} from '../types/shop.types';

/** Một trang sản phẩm đã parse. */
export type TProductListPage = {
  readonly items: readonly IProduct[];
  readonly total: number;
};

// Các tag hợp lệ; tag lạ bị bỏ qua thay vì làm hỏng sản phẩm
const TAGS: readonly string[] = ['HOT', 'POPULAR', 'NEW'];

/** Ép giá trị về object, nếu không phải thì ném lỗi dữ liệu sai định dạng. */
function record(value: unknown, what: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected an object.`);
  }
  return value as Record<string, unknown>;
}

/** Ép giá trị về mảng, nếu không phải thì ném lỗi dữ liệu sai định dạng. */
function list(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected a list.`);
  }
  return value;
}

/** Đọc field số hữu hạn bắt buộc, thiếu hoặc sai kiểu thì ném lỗi. */
function num(data: Record<string, unknown>, key: string, what: string) {
  const value = data[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Malformed ${what}: ${key} is not a number.`);
  }
  return value;
}

/** Đọc field chuỗi bắt buộc, thiếu hoặc sai kiểu thì ném lỗi. */
function str(data: Record<string, unknown>, key: string, what: string) {
  const value = data[key];
  if (typeof value !== 'string') {
    throw new Error(`Malformed ${what}: ${key} is not a string.`);
  }
  return value;
}

/** Parse một biến thể; chỉ coi là còn hàng khi server báo in_stock và tồn kho > 0. */
function parseVariant(value: unknown): IProductVariant {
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

/** Parse một sản phẩm; display_price chỉ thành giá gạch ngang khi lớn hơn giá bán. */
function parseProduct(value: unknown): IProduct {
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
    tag: tag ? (data.tag as TShopTag) : undefined,
    optionLabel: typeof data.option_label === 'string' ? data.option_label : '',
    variants: list(data.variants, 'product').map(parseVariant),
    imageUrl: typeof data.image_url === 'string' ? data.image_url : null,
  };
}

/** Parse GET /public/products; biến thể hết hàng vẫn được giữ để sheet làm mờ chúng. */
export function parseProductPage(value: unknown): TProductListPage {
  const data = record(value, 'product list');
  return {
    items: list(data.items, 'product list').map(parseProduct),
    total: num(data, 'total', 'product list'),
  };
}

/** Parse một dòng giỏ hàng. */
function parseCartLine(value: unknown): ICartLine {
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

/** Parse mọi route giỏ hàng: tất cả đều trả về toàn bộ giỏ. */
export function parseCart(value: unknown): ICart {
  const data = record(value, 'cart');
  return {
    lines: list(data.items, 'cart').map(parseCartLine),
    itemsTotal: num(data, 'items_total', 'cart'),
    shippingFee: num(data, 'shipping_fee', 'cart'),
    total: num(data, 'total', 'cart'),
  };
}

// Các trạng thái đơn hợp lệ, khớp với TOrderStatus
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

/** Parse một món trong đơn. */
function parseOrderItem(value: unknown): IOrderItem {
  const data = record(value, 'order item');
  return {
    variantId: num(data, 'variant_id', 'order item'),
    productName: str(data, 'product_name', 'order item'),
    variantName: str(data, 'variant_name', 'order item'),
    unitPrice: num(data, 'unit_price', 'order item'),
    quantity: num(data, 'quantity', 'order item'),
    lineTotal: num(data, 'line_total', 'order item'),
  };
}

/** Parse thông tin giao hàng; ghi chú là tuỳ chọn. */
function parseDelivery(value: unknown): IDeliveryInfo {
  const data = record(value, 'delivery info');
  return {
    fullName: str(data, 'full_name', 'delivery info'),
    phone: str(data, 'phone', 'delivery info'),
    address: str(data, 'address', 'delivery info'),
    note: typeof data.note === 'string' ? data.note : undefined,
  };
}

/** Parse một đơn hàng; trạng thái lạ bị từ chối để UI không bao giờ hiện trạng thái bịa ra. */
export function parseOrder(value: unknown): IOrder {
  const data = record(value, 'order');
  const status = str(data, 'status', 'order');
  if (!STATUSES.includes(status)) {
    throw new Error('Malformed order: unknown status.');
  }
  return {
    code: str(data, 'code', 'order'),
    status: status as TOrderStatus,
    items: list(data.items, 'order').map(parseOrderItem),
    itemsTotal: num(data, 'items_total', 'order'),
    shippingFee: num(data, 'shipping_fee', 'order'),
    total: num(data, 'total', 'order'),
    delivery: parseDelivery(data.delivery_info),
    shippingNote:
      typeof data.shipping_note === 'string' ? data.shipping_note : null,
    createdAt: str(data, 'created_at', 'order'),
    expiresAt: str(data, 'expires_at', 'order'),
    cancelReason:
      typeof data.cancel_reason === 'string' ? data.cancel_reason : null,
  };
}

/** Một trang đơn hàng đã parse. */
export type TOrderListPage = {
  readonly items: readonly IOrder[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
};

/** Parse GET /me/orders. */
export function parseOrderPage(value: unknown): TOrderListPage {
  const data = record(value, 'order list');
  return {
    items: list(data.items, 'order list').map(parseOrder),
    total: num(data, 'total', 'order list'),
    page: num(data, 'page', 'order list'),
    limit: num(data, 'limit', 'order list'),
  };
}

/** Parse GET /public/products/:id (cùng dạng với một phần tử trong danh sách). */
export function parseProductDetail(value: unknown): IProduct {
  return parseProduct(value);
}

/** Parse POST /checkout; chỉ dùng trang HTML tự submit. */
export function parseCheckoutHtml(value: unknown): string {
  return str(record(value, 'checkout'), 'html', 'checkout');
}
