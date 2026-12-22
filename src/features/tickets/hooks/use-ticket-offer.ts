import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { buildTicketHighlights } from '../data/ticket-selectors';
import { getTicketOfferApi } from '../services/ticket-service';
import type { ITicketHighlight } from '../types/ticket.types';

export const ticketKeys = {
  offer: ['tickets', 'offer'] as const,
  orders: ['tickets', 'orders'] as const,
};

/** Các buổi đang bán vé. Chỗ trống đổi liên tục nên mỗi lần mở màn đều tải lại. */
export function useTicketOffer() {
  return useQuery({
    queryKey: ticketKeys.offer,
    queryFn: ({ signal }) => getTicketOfferApi(signal),
    staleTime: 0,
  });
}

/** Các buổi đang bán, rút gọn cho Trang chủ; rỗng khi đang tải, lỗi hoặc không có buổi nào. */
export function useTicketHighlights(): readonly ITicketHighlight[] {
  const { data } = useTicketOffer();
  return useMemo(() => (data ? buildTicketHighlights(data) : []), [data]);
}
