/**
 * Hook "Vé của tôi".
 * Luồng: MyTicketsScreen -> useTicketOrders (file này) -> ticket-service.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelTicketOrderApi,
  listTicketOrdersApi,
} from '../services/ticket-service';
import type { ITicketOrder } from '../types/ticket.types';
import { ticketErrorMessage } from './ticket-error-message';
import { ticketKeys } from './use-ticket-offer';

/** Hỏi server xem fan còn đơn vé chờ thanh toán không (màn Hồ sơ dùng trước khi xoá tài khoản). */
export async function hasPendingTicketOrder(): Promise<boolean> {
  const orders = await listTicketOrdersApi();
  return orders.some(order => order.status === 'PENDING_PAYMENT');
}

export interface IUseTicketOrdersResult {
  /** Đơn chờ thanh toán; server chỉ cho mỗi fan một đơn. */
  readonly pending: ITicketOrder | null;
  /** Vé đã thanh toán: buổi sắp tới trước, buổi đã qua sau. */
  readonly paid: readonly ITicketOrder[];
  /** Đơn bị hủy sau khi trả tiền: đang chờ hoàn hoặc đã hoàn. */
  readonly refunds: readonly ITicketOrder[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly isRefreshing: boolean;
  readonly refresh: () => void;
  readonly cancelling: boolean;
  readonly cancelError: string | null;
  readonly cancel: (code: string) => void;
}

/** Đưa buổi sắp tới lên trước (gần nhất trước), buổi đã qua xuống sau (mới nhất trước). */
function sortPaid(orders: readonly ITicketOrder[], now: number) {
  // Buổi còn tính là "sắp tới" trong 6 giờ sau giờ bắt đầu, để vé không tụt xuống khi giải đang diễn ra
  const isPast = (order: ITicketOrder) =>
    order.session.startsAt + 6 * 60 * 60_000 < now;
  return [...orders].sort((a, b) => {
    if (isPast(a) !== isPast(b)) {
      return isPast(a) ? 1 : -1;
    }
    const gap = a.session.startsAt - b.session.startsAt;
    return isPast(a) ? -gap : gap;
  });
}

/** Đơn vé của fan, chia theo việc cần làm, và thao tác hủy đơn chưa trả. */
export function useTicketOrders(): IUseTicketOrdersResult {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ticketKeys.orders,
    queryFn: ({ signal }) => listTicketOrdersApi(signal),
    staleTime: 0,
  });
  const cancelMutation = useMutation({
    mutationFn: cancelTicketOrderApi,
    // Cả khi lỗi: đơn có thể đã đổi trạng thái ở server
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.orders });
      queryClient.invalidateQueries({ queryKey: ticketKeys.offer });
    },
  });

  const orders = query.data ?? [];
  return {
    pending: orders.find(order => order.status === 'PENDING_PAYMENT') ?? null,
    paid: sortPaid(
      orders.filter(order => order.status === 'PAID'),
      Date.now(),
    ),
    refunds: orders.filter(
      order => order.status === 'REFUND_PENDING' || order.status === 'REFUNDED',
    ),
    isLoading: query.isLoading,
    isError: query.isError,
    isRefreshing: query.isRefetching,
    refresh: () => {
      query.refetch();
    },
    cancelling: cancelMutation.isPending,
    cancelError: cancelMutation.error
      ? ticketErrorMessage(cancelMutation.error)
      : null,
    cancel: cancelMutation.mutate,
  };
}
