/**
 * Order history and one order's actions, hook layer.
 * Flow: ShopOrdersScreen / ShopOrderDetailScreen -> this file -> shop-service.
 */
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  cancelOrder,
  completeOrder,
  getOrder,
  listOrders,
} from '../services/shop-service';
import type { Order } from '../types/shop.types';
import { toShopError } from './shop-error-message';

export const shopOrderKeys = {
  all: ['shop', 'orders'] as const,
  list: ['shop', 'orders', 'list'] as const,
  detail: (code: string) => ['shop', 'orders', 'detail', code] as const,
};

export interface UseShopOrdersResult {
  readonly orders: readonly Order[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly isRefreshing: boolean;
  readonly refresh: () => void;
  readonly loadMore: () => void;
}

/** Paged order history, newest first. */
export function useShopOrders(): UseShopOrdersResult {
  const query = useInfiniteQuery({
    queryKey: shopOrderKeys.list,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => listOrders(pageParam, 20, { signal }),
    getNextPageParam: last =>
      last.page * last.limit < last.total ? last.page + 1 : undefined,
  });
  const { fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = query;
  return {
    orders: query.data?.pages.flatMap(page => page.items) ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isRefreshing: query.isRefetching && !isFetchingNextPage,
    refresh: () => {
      refetch();
    },
    loadMore: useCallback(() => {
      if (hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    }, [fetchNextPage, hasNextPage, isFetchingNextPage]),
  };
}

export interface UseShopOrderResult {
  readonly order: Order | null;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  readonly reload: () => void;
  readonly cancel: () => void;
  readonly complete: () => void;
}

/** One order plus its fan actions (cancel while unpaid, confirm receipt once delivered). */
export function useShopOrder(code: string): UseShopOrderResult {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: shopOrderKeys.detail(code),
    queryFn: ({ signal }) => getOrder(code, { signal }),
  });
  const apply = (order: Order) => {
    queryClient.setQueryData(shopOrderKeys.detail(code), order);
    queryClient.invalidateQueries({ queryKey: shopOrderKeys.list });
  };
  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(code),
    onSuccess: apply,
    // The order may have changed under us; show its real state.
    onError: () =>
      queryClient.invalidateQueries({ queryKey: shopOrderKeys.detail(code) }),
  });
  const completeMutation = useMutation({
    mutationFn: () => completeOrder(code),
    onSuccess: apply,
    onError: () =>
      queryClient.invalidateQueries({ queryKey: shopOrderKeys.detail(code) }),
  });
  const failure = cancelMutation.error ?? completeMutation.error;
  return {
    order: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    busy: cancelMutation.isPending || completeMutation.isPending,
    error: failure ? toShopError(failure).message : null,
    reload: () => {
      query.refetch();
    },
    cancel: () => cancelMutation.mutate(),
    complete: () => completeMutation.mutate(),
  };
}
