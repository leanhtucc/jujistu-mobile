import { apiRequest, COMMERCE_API_PATHS } from '@jujistu/shared/services/api';

import type {
  ICart,
  IDeliveryInfo,
  IOrder,
  IProduct,
} from '../types/shop.types';
import {
  parseCart,
  parseCheckoutHtml,
  parseOrder,
  parseOrderPage,
  parseProductDetail,
  parseProductPage,
  type TOrderListPage,
  type TProductListPage,
} from './shop-api.types';

/** Tuỳ chọn chung của mỗi request, cho phép huỷ bằng AbortSignal. */
export interface IServiceRequestOptions {
  signal?: AbortSignal;
}

/** Catalogue công khai. Một trang 100 món đủ cho shop; lọc và tìm kiếm chạy ở client. */
export async function listProductsApi(
  options?: IServiceRequestOptions,
): Promise<TProductListPage> {
  const response = await apiRequest<unknown>(
    `${COMMERCE_API_PATHS.products}?limit=100`,
    { method: 'GET', signal: options?.signal, skipAuth: true },
  );
  return parseProductPage(response);
}

/** Giỏ hàng của fan đang đăng nhập; server là nguồn sự thật. */
export async function getCartApi(
  options?: IServiceRequestOptions,
): Promise<ICart> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.cart, {
    method: 'GET',
    signal: options?.signal,
  });
  return parseCart(response);
}

/** Đặt số lượng của một biến thể (giá trị tuyệt đối, không cộng dồn); 0 là xoá dòng. */
export async function setCartItemApi(
  variantId: number,
  quantity: number,
  options?: IServiceRequestOptions,
): Promise<ICart> {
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
export async function createOrderApi(
  delivery: IDeliveryInfo,
  idempotencyKey: string,
  options?: IServiceRequestOptions,
): Promise<IOrder> {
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
export async function startCheckoutApi(
  code: string,
  options?: IServiceRequestOptions,
): Promise<string> {
  const response = await apiRequest<unknown>(
    COMMERCE_API_PATHS.orderCheckout(code),
    { method: 'POST', signal: options?.signal },
  );
  return parseCheckoutHtml(response);
}

/** Trạng thái hiện tại của một đơn của fan; poll hàm này sau khi thanh toán. */
export async function getOrderApi(
  code: string,
  options?: IServiceRequestOptions,
): Promise<IOrder> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.order(code), {
    method: 'GET',
    signal: options?.signal,
  });
  return parseOrder(response);
}

/** Huỷ đơn chưa trả; tồn kho được hoàn lại ngay. */
export async function cancelOrderApi(
  code: string,
  note?: string,
  options?: IServiceRequestOptions,
): Promise<IOrder> {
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
export async function completeOrderApi(
  code: string,
  options?: IServiceRequestOptions,
): Promise<IOrder> {
  const response = await apiRequest<unknown>(
    COMMERCE_API_PATHS.orderComplete(code),
    { method: 'POST', signal: options?.signal },
  );
  return parseOrder(response);
}

/** Một trang đơn hàng của fan, mới nhất trước. */
export async function listOrdersApi(
  page: number,
  limit = 20,
  options?: IServiceRequestOptions,
): Promise<TOrderListPage> {
  const response = await apiRequest<unknown>(
    `${COMMERCE_API_PATHS.orders}?page=${page}&limit=${limit}`,
    { method: 'GET', signal: options?.signal },
  );
  return parseOrderPage(response);
}

/** Một sản phẩm theo id; 404 PRODUCT_NOT_FOUND khi không còn được bán. */
export async function getProductApi(
  id: string,
  options?: IServiceRequestOptions,
): Promise<IProduct> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.product(id), {
    method: 'GET',
    signal: options?.signal,
    skipAuth: true,
  });
  return parseProductDetail(response);
}
