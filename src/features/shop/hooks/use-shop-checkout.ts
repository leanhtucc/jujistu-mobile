/**
 * Hook đặt hàng và thanh toán.
 * Luồng: ShopCheckoutScreen -> useShopCheckout (file này) -> shop-service.
 * Các bước: form -> tạo đơn -> trang SePay trong WebView -> poll đơn -> kết quả.
 * Trang "success" của WebView không có nghĩa là đã trả tiền: chỉ trạng thái đơn mới đúng (BE biết
 * thanh toán qua IPN của SePay), nên sau khi WebView đóng ta poll `getOrderApi`.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  cancelOrderApi,
  createOrderApi,
  getCartApi,
  getOrderApi,
  listOrdersApi,
  startCheckoutApi,
} from '../services/shop-service';
import type { ICart, IDeliveryInfo, IOrder } from '../types/shop.types';
import { toShopError } from './shop-error-message';
import { shopQueryKeys } from './use-shop';
import { shopOrderKeys } from './use-shop-orders';

// Poll đơn mỗi 2 giây, tối đa 15 lần (30 giây) chờ trạng thái rời PENDING_PAYMENT
const POLL_MS = 2000;
const POLL_TRIES = 15;
// Đoạn URL nhận biết trang quay lại sau thanh toán SePay
const RETURN_MARKER = '/payments/sepay/return/';

/** Các bước của luồng thanh toán, từ form giao hàng tới kết quả đơn. */
export type TCheckoutStep =
  | { readonly kind: 'form' }
  | { readonly kind: 'opening' }
  | { readonly kind: 'paying'; readonly html: string }
  | { readonly kind: 'confirming' }
  | { readonly kind: 'result'; readonly order: IOrder };

export interface IUseShopCheckoutResult {
  readonly step: TCheckoutStep;
  /** Giỏ hàng đang đặt; null cho tới khi tải xong. */
  readonly cart: ICart | null;
  /** Thông tin giao hàng của đơn gần nhất để điền sẵn form; null khi chưa có đơn hoặc chưa tải xong. */
  readonly lastDelivery: IDeliveryInfo | null;
  readonly busy: boolean;
  readonly error: string | null;
  readonly submit: (delivery: IDeliveryInfo) => void;
  /** Truyền mọi URL điều hướng của WebView vào; trả true nếu đó là trang quay lại sau thanh toán. */
  readonly handleNavigation: (url: string) => boolean;
  readonly retryPayment: () => void;
  readonly cancel: () => void;
}

/** Sinh Idempotency-Key ngẫu nhiên để tạo đơn không bị trùng khi gọi lại. */
function newIdempotencyKey(): string {
  return `ord-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

/**
 * Dẫn một đơn hàng từ form giao hàng tới trạng thái đã xác nhận; ngừng poll khi unmount.
 * Truyền `orderCode` để thanh toán lại đơn chưa trả (từ màn đơn hàng) thay vì tạo đơn từ giỏ.
 */
export function useShopCheckout(orderCode?: string): IUseShopCheckoutResult {
  const queryClient = useQueryClient();
  // Giỏ hàng từ server, dùng để hiển thị tóm tắt đơn ở form
  const cartQuery = useQuery({
    queryKey: shopQueryKeys.cart,
    queryFn: ({ signal }) => getCartApi({ signal }),
  });
  const lastDeliveryQuery = useQuery({
    queryKey: shopOrderKeys.lastDelivery,
    queryFn: async ({ signal }) =>
      (await listOrdersApi(1, 1, { signal })).items[0]?.delivery ?? null,
    enabled: !orderCode,
    // Đăng xuất không xoá cache shop; bỏ ngay khi rời màn để tài khoản sau không thấy địa chỉ này
    gcTime: 0,
  });
  // State bước hiện tại; có orderCode thì bỏ qua form, vào thẳng bước mở thanh toán
  const [step, setStep] = useState<TCheckoutStep>({
    kind: orderCode ? 'opening' : 'form',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Các ref giữ giá trị xuyên các lần render: key idempotency, đơn đang xử lý, cờ còn mounted
  // và bước hiện tại (để callback của WebView đọc được giá trị mới nhất)
  const key = useRef(newIdempotencyKey());
  const order = useRef<IOrder | null>(null);
  const alive = useRef(true);
  const stepKind = useRef<TCheckoutStep['kind']>('form');
  stepKind.current = step.kind;

  // Đánh dấu unmount để các tác vụ async không setState sau khi màn hình đã đóng
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Làm mới giỏ hàng và danh sách đơn sau khi đơn thay đổi (tạo, huỷ, xác nhận)
  const refreshCart = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: shopQueryKeys.cart });
    queryClient.invalidateQueries({ queryKey: shopOrderKeys.all });
  }, [queryClient]);

  // Lấy trang thanh toán SePay (HTML) cho đơn và chuyển sang bước paying
  const pay = useCallback(async (code: string) => {
    const html = await startCheckoutApi(code);
    if (alive.current) {
      setStep({ kind: 'paying', html });
    }
  }, []);

  // Bọc một tác vụ async: bật busy, xoá lỗi cũ, đổi lỗi thành câu báo cho người dùng
  const run = useCallback(async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (failure) {
      if (alive.current) {
        setError(toShopError(failure).message);
      }
    } finally {
      if (alive.current) {
        setBusy(false);
      }
    }
  }, []);

  // Thanh toán lại đơn có sẵn: ưu tiên cache chi tiết đơn, đơn không còn chờ thanh toán thì
  // hiện thẳng kết quả; lỗi thì quay về kết quả/form tuỳ đã có đơn hay chưa
  useEffect(() => {
    if (!orderCode) {
      return;
    }
    run(async () => {
      try {
        const existing =
          queryClient.getQueryData<IOrder>(shopOrderKeys.detail(orderCode)) ??
          (await getOrderApi(orderCode));
        order.current = existing;
        if (existing.status !== 'PENDING_PAYMENT') {
          setStep({ kind: 'result', order: existing });
          return;
        }
        await pay(orderCode);
      } catch (failure) {
        if (alive.current) {
          setStep(
            order.current
              ? { kind: 'result', order: order.current }
              : { kind: 'form' },
          );
        }
        throw failure;
      }
    });
  }, [orderCode, pay, queryClient, run]);

  // Gửi form: tạo đơn (một lần) rồi mở thanh toán
  const submit = useCallback(
    (delivery: IDeliveryInfo) =>
      run(async () => {
        // Lần thử trước có thể đã tạo đơn nhưng mở thanh toán lỗi; dùng lại đơn đó, không tạo đơn thứ hai
        if (!order.current) {
          order.current = await createOrderApi(delivery, key.current);
          refreshCart();
        }
        await pay(order.current.code);
      }),
    [pay, refreshCart, run],
  );

  // Sau khi WebView đóng: poll đơn tới khi hết PENDING_PAYMENT hoặc hết lượt, rồi hiện kết quả
  const confirm = useCallback(async () => {
    const code = order.current?.code;
    if (!code) {
      return;
    }
    setStep({ kind: 'confirming' });
    let latest = order.current as IOrder;
    for (let tries = 0; tries < POLL_TRIES && alive.current; tries += 1) {
      try {
        latest = await getOrderApi(code);
      } catch {
        // Một lần poll lỗi không nghiêm trọng; lần sau có thể thành công
      }
      if (latest.status !== 'PENDING_PAYMENT') {
        break;
      }
      await new Promise<void>(resolve => setTimeout(resolve, POLL_MS));
    }
    if (alive.current) {
      order.current = latest;
      setStep({ kind: 'result', order: latest });
      refreshCart();
    }
  }, [refreshCart]);

  // Nhận diện trang quay lại của SePay để chuyển sang bước xác nhận (chỉ khi đang paying)
  const handleNavigation = useCallback(
    (url: string) => {
      if (!url.includes(RETURN_MARKER)) {
        return false;
      }
      if (stepKind.current === 'paying') {
        confirm();
      }
      return true;
    },
    [confirm],
  );

  // Mở lại thanh toán cho đơn đã tạo
  const retryPayment = useCallback(
    () =>
      run(async () => {
        if (order.current) {
          await pay(order.current.code);
        }
      }),
    [pay, run],
  );

  // Huỷ đơn đã tạo, hiện kết quả và làm mới giỏ/đơn
  const cancel = useCallback(
    () =>
      run(async () => {
        if (order.current) {
          const cancelled = await cancelOrderApi(order.current.code);
          order.current = cancelled;
          setStep({ kind: 'result', order: cancelled });
          refreshCart();
        }
      }),
    [refreshCart, run],
  );

  return {
    step,
    cart: cartQuery.data ?? null,
    lastDelivery: lastDeliveryQuery.data ?? null,
    busy,
    error,
    submit,
    handleNavigation,
    retryPayment,
    cancel,
  };
}
