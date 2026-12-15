/**
 * Hook dựng view model cho thẻ vé đã mua.
 * Luồng: MyTicketsScreen / TicketPurchaseScreen -> useTicketPass (file này) -> TicketPass.
 * Chưa lưu ảnh hay mở bản đồ thật: `save` và `openMap` chỉ hiện thông báo tạm (ADR-0019).
 */
import { useCallback, useMemo, useState } from 'react';

import { useTransientMessage } from '@jujistu/shared/hooks/use-transient-message';

import { TICKET_EVENT } from '../data/ticket-content';
import { qrCells } from '../data/ticket-selectors';
import { usePurchasedTicket } from '../data/ticket-store';
import type { IPurchasedTicket } from '../types/ticket.types';

export interface ITicketInfoRow {
  readonly label: string;
  readonly value: string;
}

export interface IUseTicketPassResult {
  readonly ticket: IPurchasedTicket | null;
  readonly eventCaps: string;
  readonly venue: string;
  readonly infoRows: readonly ITicketInfoRow[];
  readonly seatIndex: number;
  readonly selectSeat: (index: number) => void;
  /** Nhãn đếm vé, ví dụ `VÉ 01 / 02`. */
  readonly counterLabel: string;
  readonly code: string;
  readonly cells: readonly boolean[];
  readonly note: string;
  readonly save: () => void;
  readonly openMap: () => void;
  readonly notice: string | null;
}

/** View model của thẻ vé đã mua: dòng thông tin sự kiện, ghế đang xem và ô mã QR. */
export function useTicketPass(): IUseTicketPassResult {
  // Vé đã mua, ghế đang xem và thông báo tạm
  const ticket = usePurchasedTicket();
  const [seatIndex, setSeatIndex] = useState(0);
  const notice = useTransientMessage();

  // Kẹp index ghế trong số ghế của vé; mỗi ghế có một mã QR riêng theo seed
  const index = ticket ? Math.min(seatIndex, ticket.seats.length - 1) : 0;
  const cells = useMemo(
    () => (ticket ? qrCells(ticket.seed + index * 101) : []),
    [ticket, index],
  );

  // Hai hành động mock: chỉ hiện thông báo, chưa lưu ảnh hay mở bản đồ thật
  const save = useCallback(
    () => notice.show('Đã lưu ảnh vé vào thư viện'),
    [notice],
  );
  const openMap = useCallback(
    () => notice.show(`Mở bản đồ · ${TICKET_EVENT.venue.split(' · ')[0]}`),
    [notice],
  );

  // Chưa có vé thì các trường dẫn xuất trả về rỗng
  return {
    ticket,
    eventCaps: TICKET_EVENT.name.toUpperCase(),
    venue: TICKET_EVENT.venue,
    infoRows: ticket
      ? [
          { label: 'NGÀY', value: `${ticket.date}/2026` },
          {
            label: 'MỞ CỬA',
            value: `${ticket.openTime} · bắt đầu ${ticket.startTime}`,
          },
          { label: 'CỔNG', value: TICKET_EVENT.gate },
          { label: 'KHU', value: ticket.zoneName },
        ]
      : [],
    seatIndex: index,
    selectSeat: setSeatIndex,
    counterLabel: ticket
      ? `VÉ ${String(index + 1).padStart(2, '0')} / ${String(
          ticket.count,
        ).padStart(2, '0')}`
      : '',
    code: ticket ? `${ticket.code}-${index + 1}` : '',
    cells,
    note: ticket
      ? `Xuất trình mã QR tại ${TICKET_EVENT.gate} · mở cửa ${ticket.openTime}. Mỗi mã dùng cho một người vào cửa.`
      : '',
    save,
    openMap,
    notice: notice.message,
  };
}
