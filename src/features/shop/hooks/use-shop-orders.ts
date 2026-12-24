/**
 * Hook lịch sử đơn hàng và thao tác trên một đơn.
 * Luồng: ShopOrdersScreen / ShopOrderDetailScreen -> file này -> shop-service.
 */
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  cancelOrderApi,
  completeOrderApi,
  getOrderApi,
  listOrdersApi,
} from '../services/shop-service';
import type { IOrder } from '../types/shop.types';
import { toShopError } from './shop-error-message';

/** Query key của danh sách và chi tiết đơn hàng. */
export const shopOrderKeys = {
  all: ['shop', 'orders'] as const,
  list: ['shop', 'orders', 'list'] as const,
  lastDelivery: ['shop', 'orders', 'last-delivery'] as const,
  detail: (code: string) => ['shop', 'orders', 'detail', code] as const,
};

/**
 * Hỏi server xem fan còn đơn hàng chờ thanh toán không (màn Hồ sơ dùng trước khi xoá tài khoản).
 * Chỉ xem 20 đơn mới nhất: đơn chờ tự huỷ sau 15 phút nên luôn nằm ở đầu danh sách.
 */
export async function hasPendingShopOrder(): Promise<boolean> {
  const page = await listOrdersApi(1);
  return page.items.some(order => order.status === 'PENDING_PAYMENT');
}

export interface IUseShopOrdersResult {
  readonly orders: readonly IOrder[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly isRefreshing: boolean;
  readonly refresh: () => void;
  readonly loadMore: () => void;
}

/** Lịch sử đơn hàng theo trang, mới nhất trước. */
export function useShopOrders(): IUseShopOrdersResult {
  // Phân trang vô hạn: còn trang kế khi số đã tải chưa đủ total
  const query = useInfiniteQuery({
    queryKey: shopOrderKeys.list,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      listOrdersApi(pageParam, 20, { signal }),
    getNextPageParam: last =>
      last.page * last.limit < last.total ? last.page + 1 : undefined,
  });
  // Tải thêm chỉ khi còn trang và chưa có yêu cầu đang chạy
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

export interface IUseShopOrderResult {
  readonly order: IOrder | null;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  readonly reload: () => void;
  readonly cancel: () => void;
  readonly complete: () => void;
}

/** Một đơn hàng cùng thao tác của fan: huỷ khi chưa trả tiền, xác nhận đã nhận hàng khi đã giao. */
export function useShopOrder(code: string): IUseShopOrderResult {
  const queryClient = useQueryClient();
  // Chi tiết đơn từ server
  const query = useQuery({
    queryKey: shopOrderKeys.detail(code),
    queryFn: ({ signal }) => getOrderApi(code, { signal }),
  });
  // Ghi đơn mới vào cache chi tiết và làm mới danh sách đơn
  const apply = (order: IOrder) => {
    queryClient.setQueryData(shopOrderKeys.detail(code), order);
    queryClient.invalidateQueries({ queryKey: shopOrderKeys.list });
  };
  // Hai mutation huỷ đơn / xác nhận đã nhận hàng, cùng cập nhật cache khi thành công
  const cancelMutation = useMutation({
    mutationFn: () => cancelOrderApi(code),
    onSuccess: apply,
    // Đơn có thể đã đổi trạng thái ở phía server; tải lại để hiện trạng thái thật
    onError: () =>
      queryClient.invalidateQueries({ queryKey: shopOrderKeys.detail(code) }),
  });
  const completeMutation = useMutation({
    mutationFn: () => completeOrderApi(code),
    onSuccess: apply,
    onError: () =>
      queryClient.invalidateQueries({ queryKey: shopOrderKeys.detail(code) }),
  });
  // Lỗi của mutation nào cũng được đổi thành câu báo cho người dùng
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
