/**
 * Ordering and payment, hook layer.
 * Flow: ShopCheckoutScreen -> useShopCheckout (this file) -> shop-service.
 * Steps: form -> create order -> SePay page in a WebView -> poll the order -> result.
 * The WebView "success" page does not mean paid: only the order status does (BE learns of the
 * payment through SePay's IPN), so after the WebView closes we poll `getOrder`.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  cancelOrder,
  createOrder,
  getCart,
  getOrder,
  startCheckout,
} from '../services/shop-service';
import type { Cart, DeliveryInfo, Order } from '../types/shop.types';
import { toShopError } from './shop-error-message';
import { shopQueryKeys } from './use-shop';
import { shopOrderKeys } from './use-shop-orders';

const POLL_MS = 2000;
const POLL_TRIES = 15;
const RETURN_MARKER = '/payments/sepay/return/';

export type CheckoutStep =
  | { readonly kind: 'form' }
  | { readonly kind: 'opening' }
  | { readonly kind: 'paying'; readonly html: string }
  | { readonly kind: 'confirming' }
  | { readonly kind: 'result'; readonly order: Order };

export interface UseShopCheckoutResult {
  readonly step: CheckoutStep;
  /** The cart being ordered; null until loaded. */
  readonly cart: Cart | null;
  readonly busy: boolean;
  readonly error: string | null;
  readonly submit: (delivery: DeliveryInfo) => void;
  /** Feed every WebView navigation URL; returns true when it was the payment return page. */
  readonly handleNavigation: (url: string) => boolean;
  readonly retryPayment: () => void;
  readonly cancel: () => void;
}

function newIdempotencyKey(): string {
  return `ord-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

/** Drives one order from delivery form to a confirmed status. Polling stops on unmount. */
/**
 * Pass `orderCode` to pay an existing unpaid order (from the order screens) instead of
 * creating one from the cart.
 */
export function useShopCheckout(orderCode?: string): UseShopCheckoutResult {
  const queryClient = useQueryClient();
  const cartQuery = useQuery({
    queryKey: shopQueryKeys.cart,
    queryFn: ({ signal }) => getCart({ signal }),
  });
  const [step, setStep] = useState<CheckoutStep>({
    kind: orderCode ? 'opening' : 'form',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef(newIdempotencyKey());
  const order = useRef<Order | null>(null);
  const alive = useRef(true);
  const stepKind = useRef<CheckoutStep['kind']>('form');
  stepKind.current = step.kind;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refreshCart = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: shopQueryKeys.cart });
    queryClient.invalidateQueries({ queryKey: shopOrderKeys.all });
  }, [queryClient]);

  const pay = useCallback(async (code: string) => {
    const html = await startCheckout(code);
    if (alive.current) {
      setStep({ kind: 'paying', html });
    }
  }, []);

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

  useEffect(() => {
    if (!orderCode) {
      return;
    }
    run(async () => {
      try {
        const existing =
          queryClient.getQueryData<Order>(shopOrderKeys.detail(orderCode)) ??
          (await getOrder(orderCode));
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

  const submit = useCallback(
    (delivery: DeliveryInfo) =>
      run(async () => {
        // A previous attempt may have created the order but failed to open payment.
        if (!order.current) {
          order.current = await createOrder(delivery, key.current);
          refreshCart();
        }
        await pay(order.current.code);
      }),
    [pay, refreshCart, run],
  );

  const confirm = useCallback(async () => {
    const code = order.current?.code;
    if (!code) {
      return;
    }
    setStep({ kind: 'confirming' });
    let latest = order.current as Order;
    for (let tries = 0; tries < POLL_TRIES && alive.current; tries += 1) {
      try {
        latest = await getOrder(code);
      } catch {
        // A single failed poll is not fatal; the next one may succeed.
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

  const retryPayment = useCallback(
    () =>
      run(async () => {
        if (order.current) {
          await pay(order.current.code);
        }
      }),
    [pay, run],
  );

  const cancel = useCallback(
    () =>
      run(async () => {
        if (order.current) {
          const cancelled = await cancelOrder(order.current.code);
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
    busy,
    error,
    submit,
    handleNavigation,
    retryPayment,
    cancel,
  };
}
