/**
 * Hook thanh toán một đơn vé đã giữ chỗ.
 * Luồng: TicketPaymentPanel -> useTicketPayment (file này) -> ticket-service.
 * Trang "success" của WebView không có nghĩa là đã trả tiền: server biết qua IPN của SePay, nên sau khi
 * WebView quay lại ta hỏi lại đơn tới khi đổi trạng thái (giống useShopCheckout).
 */
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  cancelTicketOrderApi,
  getTicketOrderApi,
  startTicketCheckoutApi,
} from '../services/ticket-service';
import type { ITicketOrder } from '../types/ticket.types';
import { ticketErrorMessage } from './ticket-error-message';
import { ticketKeys } from './use-ticket-offer';

// Hỏi lại đơn mỗi 2 giây, tối đa 15 lần (30 giây)
const POLL_MS = 2000;
const POLL_TRIES = 15;
const RETURN_MARKER = '/payments/sepay/return/';

export type TTicketPaymentStep =
  | { readonly kind: 'opening' }
  | { readonly kind: 'paying'; readonly html: string }
  | { readonly kind: 'confirming' }
  | { readonly kind: 'result'; readonly order: ITicketOrder };

export interface IUseTicketPaymentResult {
  readonly step: TTicketPaymentStep;
  readonly busy: boolean;
  readonly error: string | null;
  /** Truyền mọi URL điều hướng của WebView vào; trả true nếu đó là trang quay lại sau thanh toán. */
  readonly handleNavigation: (url: string) => boolean;
  readonly retry: () => void;
  readonly cancel: () => void;
}

/** Mở trang SePay cho `order`, chờ server xác nhận rồi gọi `onPaid`; ngừng hỏi lại khi unmount. */
export function useTicketPayment(
  order: ITicketOrder,
  onPaid: (order: ITicketOrder) => void,
): IUseTicketPaymentResult {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<TTicketPaymentStep>({ kind: 'opening' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  const { code } = order;
  // Ref để callback của WebView và vòng hỏi lại luôn đọc giá trị mới nhất
  const stepKind = useRef<TTicketPaymentStep['kind']>('opening');
  stepKind.current = step.kind;
  const latest = useRef(order);
  const notifyPaid = useRef(onPaid);
  notifyPaid.current = onPaid;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Nhận trạng thái mới của đơn: làm mới danh sách vé, đã trả thì báo ra ngoài, còn lại hiện kết quả
  const settle = useCallback(
    (next: ITicketOrder) => {
      latest.current = next;
      queryClient.invalidateQueries({ queryKey: ticketKeys.orders });
      queryClient.invalidateQueries({ queryKey: ticketKeys.offer });
      if (!alive.current) {
        return;
      }
      if (next.status === 'PAID') {
        notifyPaid.current(next);
      } else {
        setStep({ kind: 'result', order: next });
      }
    },
    [queryClient],
  );

  // Chạy một thao tác; lỗi thì báo và tải lại đơn, vì đơn có thể vừa hết hạn hoặc vừa được trả
  const run = useCallback(
    async (work: () => Promise<void>) => {
      setBusy(true);
      setError(null);
      try {
        await work();
      } catch (failure) {
        if (alive.current) {
          setError(ticketErrorMessage(failure));
        }
        settle(await getTicketOrderApi(code).catch(() => latest.current));
      } finally {
        if (alive.current) {
          setBusy(false);
        }
      }
    },
    [code, settle],
  );

  const open = useCallback(
    () =>
      run(async () => {
        const html = await startTicketCheckoutApi(code);
        if (alive.current) {
          setStep({ kind: 'paying', html });
        }
      }),
    [code, run],
  );

  useEffect(() => {
    open();
  }, [open]);

  const confirm = useCallback(async () => {
    setStep({ kind: 'confirming' });
    let next = latest.current;
    for (let tries = 0; tries < POLL_TRIES && alive.current; tries += 1) {
      try {
        next = await getTicketOrderApi(code);
      } catch {
        // Một lần hỏi lỗi không nghiêm trọng; lần sau có thể thành công
      }
      if (next.status !== 'PENDING_PAYMENT') {
        break;
      }
      await new Promise<void>(resolve => setTimeout(resolve, POLL_MS));
    }
    settle(next);
  }, [code, settle]);

  const handleNavigation = useCallback(
    (url: string) => {
      if (!url.includes(RETURN_MARKER)) {
        return false;
      }
      if (stepKind.current === 'paying') {
        stepKind.current = 'confirming';
        confirm();
      }
      return true;
    },
    [confirm],
  );

  const cancel = useCallback(
    () => run(async () => settle(await cancelTicketOrderApi(code))),
    [code, run, settle],
  );

  return { step, busy, error, handleNavigation, retry: open, cancel };
}
