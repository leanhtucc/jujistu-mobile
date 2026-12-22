/**
 * Hook luồng chọn chỗ và đặt vé.
 * Luồng: TicketPurchaseScreen -> useTicketPurchase (file này) -> TicketSeatMap /
 * TicketZonePanel / TicketConfirmSheet; đặt xong thì TicketPaymentPanel thanh toán `order`.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { useTransientMessage } from '@jujistu/shared/hooks/use-transient-message';

import {
  buildSeatRows,
  buildZoneAvailability,
  computePricing,
  findZone,
  formatVnd,
  priceFrom,
  resolveZone,
  sortSeats,
} from '../data/ticket-selectors';
import { createTicketOrderApi } from '../services/ticket-service';
import type {
  ISeatRow,
  ITicketOrder,
  ITicketSession,
  ITicketZone,
  IZoneAvailability,
  TTicketSelection,
  TZoneId,
} from '../types/ticket.types';
import {
  isPendingOrderError,
  ticketErrorMessage,
} from './ticket-error-message';
import { ticketKeys, useTicketOffer } from './use-ticket-offer';

export interface ISummaryRow {
  readonly label: string;
  readonly value: string;
}

export interface IUseTicketPurchaseOptions {
  /** Buổi chọn sẵn, ví dụ từ thẻ vé ở Trang chủ. */
  readonly initialSessionId?: number;
  /** Khán đài chọn sẵn khi mở luồng. */
  readonly initialZone?: TZoneId;
}

/** Dữ liệu và thao tác của bước chọn chỗ; chỉ có khi có buổi đang bán. */
export interface ITicketPicker {
  readonly sessions: readonly ITicketSession[];
  readonly session: ITicketSession;
  readonly priceFromLabel: string;
  readonly zones: readonly IZoneAvailability[];
  readonly zone: ITicketZone;
  readonly seatRows: readonly ISeatRow[];
  readonly quantity: number;
  readonly maxQuantity: number;
  readonly summaryLeft: string;
  readonly summaryRight: string;
  readonly canContinue: boolean;
  readonly continueLabel: string;
  readonly summaryRows: readonly ISummaryRow[];
  readonly totalLabel: string;
}

export interface IUseTicketPurchaseResult {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly reload: () => void;
  readonly picker: ITicketPicker | null;
  readonly selectSession: (id: number) => void;
  readonly selectZone: (zoneId: TZoneId) => void;
  readonly toggleSeat: (seatId: string) => void;
  readonly changeGeneralQuantity: (delta: number) => void;
  readonly confirmOpen: boolean;
  readonly openConfirm: () => void;
  readonly closeConfirm: () => void;
  readonly placing: boolean;
  readonly placeError: string | null;
  /** Lỗi do còn đơn cũ chờ thanh toán: màn hình mời sang "Vé của tôi". */
  readonly hasPendingOrder: boolean;
  readonly placeOrder: () => void;
  /** Đơn đã giữ chỗ, đang chờ thanh toán. */
  readonly order: ITicketOrder | null;
  /** Bỏ đơn hiện tại khỏi màn hình để quay lại chọn chỗ. */
  readonly clearOrder: () => void;
  readonly notice: string | null;
}

/** Sinh Idempotency-Key ngẫu nhiên để gửi lại sau lỗi mạng không giữ chỗ hai lần. */
function newIdempotencyKey(): string {
  return `tkt-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 12)}`;
}

/** Giữ lựa chọn buổi, khu, ghế hoặc số vé tự do, và đặt đơn giữ chỗ trên server. */
export function useTicketPurchase({
  initialSessionId,
  initialZone = 'vip',
}: IUseTicketPurchaseOptions = {}): IUseTicketPurchaseResult {
  const queryClient = useQueryClient();
  const offerQuery = useTicketOffer();
  const [sessionId, setSessionId] = useState(initialSessionId);
  const [zoneId, setZoneId] = useState<TZoneId>(initialZone);
  const [pickedSeats, setPickedSeats] = useState<readonly string[]>([]);
  const [generalQuantity, setGeneralQuantity] = useState(2);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [order, setOrder] = useState<ITicketOrder | null>(null);
  const notice = useTransientMessage();
  // Key gắn với đúng một lựa chọn: đổi lựa chọn là một lần đặt mới
  const attempt = useRef({ selection: '', key: '' });

  // Dữ liệu suy ra; ghế vừa bị người khác giữ (sau khi tải lại) tự rời khỏi lựa chọn
  const offer = offerQuery.data;
  const session =
    offer?.sessions.find(item => item.id === sessionId) ?? offer?.sessions[0];
  const zone = session ? resolveZone(session, zoneId) : null;
  const seats = useMemo(
    () =>
      sortSeats(
        pickedSeats.filter(seat => zone && !zone.takenSeats.includes(seat)),
      ),
    [pickedSeats, zone],
  );
  const maxQuantity = zone ? Math.min(zone.maxPerOrder, zone.remaining) : 0;
  const quantity = zone?.generalAdmission
    ? Math.min(generalQuantity, maxQuantity)
    : seats.length;

  const mutation = useMutation({
    mutationFn: (selection: TTicketSelection) => {
      const signature = JSON.stringify(selection);
      if (attempt.current.selection !== signature) {
        attempt.current = { selection: signature, key: newIdempotencyKey() };
      }
      return createTicketOrderApi(selection, attempt.current.key);
    },
    onSuccess: placed => {
      attempt.current = { selection: '', key: '' };
      setOrder(placed);
      setConfirmOpen(false);
      setPickedSeats([]);
    },
    // Dù được hay không, số chỗ trên sơ đồ có thể đã cũ
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ticketKeys.offer });
      queryClient.invalidateQueries({ queryKey: ticketKeys.orders });
    },
  });
  const { isPending: placing, mutate, reset } = mutation;

  const selectSession = useCallback((id: number) => {
    setSessionId(id);
    setPickedSeats([]);
  }, []);

  const selectZone = (nextZone: TZoneId) => {
    if (!session) {
      return;
    }
    const target = findZone(session, nextZone);
    if (target.remaining === 0) {
      notice.show(
        target.capacity === 0
          ? `${target.name} không mở bán buổi này`
          : `${target.name} đã hết vé buổi này`,
      );
      return;
    }
    setZoneId(nextZone);
    setPickedSeats([]);
  };

  const toggleSeat = (seatId: string) => {
    if (!zone) {
      return;
    }
    if (zone.takenSeats.includes(seatId)) {
      notice.show(`Ghế ${seatId} đã có người mua`);
      return;
    }
    if (seats.includes(seatId)) {
      setPickedSeats(seats.filter(item => item !== seatId));
      return;
    }
    if (seats.length >= zone.maxPerOrder) {
      notice.show(`Mỗi lần mua tối đa ${zone.maxPerOrder} vé`);
      return;
    }
    setPickedSeats([...seats, seatId]);
  };

  const changeGeneralQuantity = (delta: number) => {
    if (delta > 0 && quantity >= maxQuantity) {
      notice.show(`Mỗi lần mua tối đa ${maxQuantity} vé tự do`);
      return;
    }
    setGeneralQuantity(Math.max(1, quantity + delta));
  };

  let picker: ITicketPicker | null = null;
  if (offer && session && zone) {
    const pricing = computePricing(zone.price, offer.serviceFee, quantity);
    const seatText = zone.generalAdmission
      ? `${quantity} ghế tự do`
      : seats.join(', ');
    picker = {
      sessions: offer.sessions,
      session,
      priceFromLabel: formatVnd(priceFrom(session)),
      zones: buildZoneAvailability(session, zone.id),
      zone,
      seatRows: buildSeatRows(zone, seats),
      quantity,
      maxQuantity,
      summaryLeft:
        quantity > 0
          ? `${session.date} · ${zone.name} · ${
              zone.generalAdmission ? 'ghế tự do' : seatText
            }`
          : `${session.date} · Chạm vào ghế trống để chọn`,
      summaryRight: quantity > 0 ? `${quantity} vé` : '',
      canContinue: quantity > 0,
      continueLabel:
        quantity > 0
          ? `Tiếp tục · ${formatVnd(pricing.subtotal)}`
          : 'Chọn ít nhất 1 ghế',
      summaryRows: [
        {
          label: 'Buổi',
          value: `${session.date} · ${session.kindShort} · ${session.startTime}`,
        },
        { label: 'Khu', value: zone.name },
        { label: 'Ghế', value: seatText },
        { label: 'Giá vé', value: `${quantity} × ${formatVnd(zone.price)}` },
        { label: 'Phí dịch vụ', value: formatVnd(pricing.fee) },
      ],
      totalLabel: formatVnd(pricing.total),
    };
  }

  return {
    isLoading: offerQuery.isLoading,
    isError: offerQuery.isError && !offer,
    reload: () => {
      offerQuery.refetch();
    },
    picker,
    selectSession,
    selectZone,
    toggleSeat,
    changeGeneralQuantity,
    confirmOpen,
    openConfirm: () => {
      reset();
      setConfirmOpen(true);
    },
    closeConfirm: () => setConfirmOpen(false),
    placing,
    placeError: mutation.error ? ticketErrorMessage(mutation.error) : null,
    hasPendingOrder: isPendingOrderError(mutation.error),
    placeOrder: () => {
      if (!zone || quantity === 0 || placing) {
        return;
      }
      mutate(
        zone.generalAdmission
          ? { zoneId: zone.apiId, quantity }
          : { zoneId: zone.apiId, seats },
      );
    },
    order,
    clearOrder: () => setOrder(null),
    notice: notice.message,
  };
}
