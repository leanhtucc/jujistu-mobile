import { useSyncExternalStore } from 'react';

import type { IPurchasedTicket } from '../types/ticket.types';

/**
 * Store trong bộ nhớ cho vé mua trong phiên này. Đóng vai ticket service để màn mua vé
 * và màn "vé của tôi" dùng chung một nguồn; sẽ được thay bằng hook gọi API.
 */
let current: IPurchasedTicket | null = null;
let purchases = 0;
const listeners = new Set<() => void>();

/** Báo cho mọi listener biết vé đã thay đổi. */
function emit() {
  listeners.forEach(listener => listener());
}

/** Đăng ký listener (cho `useSyncExternalStore`); trả về hàm huỷ đăng ký. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Vé đã mua trong phiên, hoặc null nếu chưa mua. */
export function getPurchasedTicket(): IPurchasedTicket | null {
  return current;
}

/** Lưu vé vừa mua, tăng bộ đếm lượt mua và thông báo cho các màn đang theo dõi. */
export function savePurchasedTicket(ticket: IPurchasedTicket): void {
  current = ticket;
  purchases += 1;
  emit();
}

/** Seed cho vé kế tiếp: ổn định và khác nhau theo từng lượt mua. */
export function nextTicketSeed(): number {
  return 4217 + purchases * 101;
}

/** Xoá vé và bộ đếm lượt mua, thông báo cho các màn đang theo dõi. */
export function resetTicketStore(): void {
  current = null;
  purchases = 0;
  emit();
}

/** Hook đọc vé đã mua và render lại khi store thay đổi. */
export function usePurchasedTicket(): IPurchasedTicket | null {
  return useSyncExternalStore(
    subscribe,
    getPurchasedTicket,
    getPurchasedTicket,
  );
}
