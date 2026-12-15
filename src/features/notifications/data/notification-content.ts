import type { INotificationItem } from '../types/notification.types';

/**
 * Thông báo tĩnh cho prototype v4 (Phase 1). Sẽ được thay bằng hook của feature
 * dùng notification service khi có API.
 */
export const NOTIFICATIONS: readonly INotificationItem[] = [
  {
    id: 'final-starts',
    icon: 'playCirclePhosphor',
    title: 'Chung kết NoGi 69 kg bắt đầu lúc 20:00 · Thảm 1',
    timeLabel: 'Vừa xong',
    target: {
      type: 'tournament',
      tournamentId: 'nat26',
      tab: 'Lịch thi đấu',
    },
  },
  {
    id: 'login-coins',
    icon: 'coinsPhosphor',
    title: 'Bạn còn Xu đăng nhập hôm nay chưa nhận',
    timeLabel: '2 giờ trước',
    target: { type: 'missions' },
  },
  {
    id: 'order-shipping',
    icon: 'storefront',
    title: 'Đơn #JJ-2026-0139 đang được giao',
    timeLabel: 'Hôm qua',
    target: { type: 'shop' },
  },
];
