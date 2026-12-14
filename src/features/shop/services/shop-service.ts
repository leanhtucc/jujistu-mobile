import { apiRequest, COMMERCE_API_PATHS } from '@jujistu/shared/services/api';

import type { Cart, DeliveryInfo, Order, Product } from '../types/shop.types';
import {
  parseCart,
  parseCheckoutHtml,
  parseOrder,
  parseOrderPage,
  parseProductDetail,
  parseProductPage,
  type OrderListPage,
  type ProductListPage,
} from './shop-api.types';

/** Tuỳ chọn chung của mỗi request, cho phép huỷ bằng AbortSignal. */
export interface ServiceRequestOptions {
  signal?: AbortSignal;
}

/** Catalogue công khai. Một trang 100 món đủ cho shop; lọc và tìm kiếm chạy ở client. */
export async function listProducts(
  options?: ServiceRequestOptions,
): Promise<ProductListPage> {
  const response = await apiRequest<unknown>(
    `${COMMERCE_API_PATHS.products}?limit=100`,
    { method: 'GET', signal: options?.signal, skipAuth: true },
  );
  return parseProductPage(response);
}

/** Giỏ hàng của fan đang đăng nhập; server là nguồn sự thật. */
export async function getCart(options?: ServiceRequestOptions): Promise<Cart> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.cart, {
    method: 'GET',
    signal: options?.signal,
  });
  return parseCart(response);
}

/** Đặt số lượng của một biến thể (giá trị tuyệt đối, không cộng dồn); 0 là xoá dòng. */
export async function setCartItem(
  variantId: number,
  quantity: number,
  options?: ServiceRequestOptions,
): Promise<Cart> {
  const response = await apiRequest<unknown>(
    COMMERCE_API_PATHS.cartItem(variantId),
    { method: 'PUT', body: { quantity }, signal: options?.signal },
  );
  return parseCart(response);
}

/**
 * Đặt hàng toàn bộ giỏ. Idempotency key giúp retry sau lỗi mạng trả về đúng đơn cũ thay vì tạo
 * đơn thứ hai; mỗi lần đặt mới phải dùng key mới.
 */
export async function createOrder(
  delivery: DeliveryInfo,
  idempotencyKey: string,
  options?: ServiceRequestOptions,
): Promise<Order> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.orders, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: {
      delivery_info: {
        full_name: delivery.fullName,
        phone: delivery.phone,
        address: delivery.address,
        ...(delivery.note ? { note: delivery.note } : {}),
      },
    },
    signal: options?.signal,
  });
  return parseOrder(response);
}

/** Trả về trang form SePay tự submit để nạp vào WebView. */
export async function startCheckout(
  code: string,
  options?: ServiceRequestOptions,
): Promise<string> {
  const response = await apiRequest<unknown>(
    COMMERCE_API_PATHS.orderCheckout(code),
    { method: 'POST', signal: options?.signal },
  );
  return parseCheckoutHtml(response);
}

/** Trạng thái hiện tại của một đơn của fan; poll hàm này sau khi thanh toán. */
export async function getOrder(
  code: string,
  options?: ServiceRequestOptions,
): Promise<Order> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.order(code), {
    method: 'GET',
    signal: options?.signal,
  });
  return parseOrder(response);
}

/** Huỷ đơn chưa trả; tồn kho được hoàn lại ngay. */
export async function cancelOrder(
  code: string,
  note?: string,
  options?: ServiceRequestOptions,
): Promise<Order> {
  const response = await apiRequest<unknown>(
    COMMERCE_API_PATHS.orderCancel(code),
    {
      method: 'POST',
      ...(note ? { body: { note } } : {}),
      signal: options?.signal,
    },
  );
  return parseOrder(response);
}

/** Xác nhận đơn DELIVERED là đã nhận hàng (-> COMPLETED). */
export async function completeOrder(
  code: string,
  options?: ServiceRequestOptions,
): Promise<Order> {
  const response = await apiRequest<unknown>(
    COMMERCE_API_PATHS.orderComplete(code),
    { method: 'POST', signal: options?.signal },
  );
  return parseOrder(response);
}

/** Một trang đơn hàng của fan, mới nhất trước. */
export async function listOrders(
  page: number,
  limit = 20,
  options?: ServiceRequestOptions,
): Promise<OrderListPage> {
  const response = await apiRequest<unknown>(
    `${COMMERCE_API_PATHS.orders}?page=${page}&limit=${limit}`,
    { method: 'GET', signal: options?.signal },
  );
  return parseOrderPage(response);
}

/** Một sản phẩm theo id; 404 PRODUCT_NOT_FOUND khi không còn được bán. */
export async function getProduct(
  id: string,
  options?: ServiceRequestOptions,
): Promise<Product> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.product(id), {
    method: 'GET',
    signal: options?.signal,
    skipAuth: true,
  });
  return parseProductDetail(response);
}
