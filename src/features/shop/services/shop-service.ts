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

export interface ServiceRequestOptions {
  signal?: AbortSignal;
}

/** Public catalogue. One page of 100 covers the shop; filtering and search run on the client. */
export async function listProducts(
  options?: ServiceRequestOptions,
): Promise<ProductListPage> {
  const response = await apiRequest<unknown>(
    `${COMMERCE_API_PATHS.products}?limit=100`,
    { method: 'GET', signal: options?.signal, skipAuth: true },
  );
  return parseProductPage(response);
}

/** The signed-in fan's cart. The server is the source of truth. */
export async function getCart(options?: ServiceRequestOptions): Promise<Cart> {
  const response = await apiRequest<unknown>(COMMERCE_API_PATHS.cart, {
    method: 'GET',
    signal: options?.signal,
  });
  return parseCart(response);
}

/** Sets a variant's quantity (absolute, not added); 0 removes the line. */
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
 * Orders the whole cart. The idempotency key makes a retry after a network error return the
 * same order instead of creating a second one; use a fresh key for each new attempt.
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

/** Returns the self-submitting SePay form page to load in a WebView. */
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

/** Current state of one of the fan's orders; poll it after payment. */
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

/** Cancels an unpaid order; its stock goes back immediately. */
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

/** Confirms a DELIVERED order as received (-> COMPLETED). */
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

/** One page of the fan's orders, newest first. */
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

/** One product by id; 404 PRODUCT_NOT_FOUND when it is no longer sold. */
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
