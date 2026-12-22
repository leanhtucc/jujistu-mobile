import { apiRequest, COMMERCE_API_PATHS } from '@jujistu/shared/services/api';

import type {
  ITicketOffer,
  ITicketOrder,
  TTicketSelection,
} from '../types/ticket.types';
import {
  parseTicketCheckoutHtml,
  parseTicketOffer,
  parseTicketOrder,
  parseTicketOrders,
} from './ticket-api.types';

/** Các buổi đang bán vé, công khai. */
export async function getTicketOfferApi(
  signal?: AbortSignal,
): Promise<ITicketOffer> {
  return parseTicketOffer(
    await apiRequest<unknown>(COMMERCE_API_PATHS.ticketSessions, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

/** Giữ chỗ 15 phút. Gửi lại cùng `idempotencyKey` thì server trả đơn cũ, không giữ chỗ hai lần. */
export async function createTicketOrderApi(
  selection: TTicketSelection,
  idempotencyKey: string,
): Promise<ITicketOrder> {
  const { zoneId, ...seats } = selection;
  return parseTicketOrder(
    await apiRequest<unknown>(COMMERCE_API_PATHS.ticketOrders, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: { zone_id: zoneId, ...seats },
    }),
  );
}

/** Đơn vé của fan, mới nhất trước. shortcut: 50 đơn gần nhất, thêm phân trang khi có fan mua nhiều hơn. */
export async function listTicketOrdersApi(
  signal?: AbortSignal,
): Promise<readonly ITicketOrder[]> {
  return parseTicketOrders(
    await apiRequest<unknown>(`${COMMERCE_API_PATHS.ticketOrders}?limit=50`, {
      method: 'GET',
      signal,
    }),
  );
}

/** Trạng thái hiện tại của một đơn vé; hỏi lại hàm này sau khi thanh toán. */
export async function getTicketOrderApi(code: string): Promise<ITicketOrder> {
  return parseTicketOrder(
    await apiRequest<unknown>(COMMERCE_API_PATHS.ticketOrder(code), {
      method: 'GET',
    }),
  );
}

/** Hủy đơn chưa thanh toán, nhả chỗ ngay. */
export async function cancelTicketOrderApi(
  code: string,
): Promise<ITicketOrder> {
  return parseTicketOrder(
    await apiRequest<unknown>(COMMERCE_API_PATHS.ticketOrderCancel(code), {
      method: 'POST',
    }),
  );
}

/** Trang form SePay tự submit để nạp vào WebView. */
export async function startTicketCheckoutApi(code: string): Promise<string> {
  return parseTicketCheckoutHtml(
    await apiRequest<unknown>(COMMERCE_API_PATHS.ticketOrderCheckout(code), {
      method: 'POST',
    }),
  );
}
