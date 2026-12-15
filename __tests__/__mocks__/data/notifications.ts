/**
 * Notification test fixtures (test-only, never imported from src).
 * Flow covered: notification list -> open centre (marks read) -> select item -> app navigates
 * to the item's target (tournament, missions, shop).
 * The feature has no per-item read flag; read state is the hook's `hasUnread`,
 * so the read/unread mix is expressed through `UNREAD_IDS`.
 */
import type {
  INotificationItem,
  TNotificationTarget,
} from '../../../src/features/notifications/types/notification.types';

/** One target of every TNotificationTarget variant, plus every tournament tab. */
export const TARGETS: readonly TNotificationTarget[] = [
  { type: 'tournament', tournamentId: 'nat26', tab: 'Lịch thi đấu' },
  { type: 'tournament', tournamentId: 'nat26', tab: 'Kết quả' },
  { type: 'tournament', tournamentId: 'nat26', tab: 'Tổng sắp' },
  { type: 'missions' },
  { type: 'shop' },
];

/** Builds a notification, overriding any field. */
export function makeNotification(
  overrides: Partial<INotificationItem> = {},
): INotificationItem {
  return {
    id: 'notif-fixture-1',
    icon: 'storefront',
    title: 'Đơn #JJ-2026-0001 đang được giao',
    timeLabel: 'Vừa xong',
    target: { type: 'shop' },
    ...overrides,
  };
}

/** Tournament-schedule notification. */
export const NOTIFICATION_TOURNAMENT = makeNotification({
  id: 'notif-tournament',
  icon: 'playCirclePhosphor',
  title: 'Chung kết NoGi 69 kg bắt đầu lúc 20:00 · Thảm 1',
  target: TARGETS[0],
});
/** Missions notification. */
export const NOTIFICATION_MISSIONS = makeNotification({
  id: 'notif-missions',
  icon: 'coinsPhosphor',
  title: 'Bạn còn Xu đăng nhập hôm nay chưa nhận',
  timeLabel: '2 giờ trước',
  target: { type: 'missions' },
});
/** Shop notification. */
export const NOTIFICATION_SHOP = makeNotification({
  id: 'notif-shop',
  timeLabel: 'Hôm qua',
});

/** Notifications covering every target type. */
export const NOTIFICATIONS_ALL_TARGETS: readonly INotificationItem[] = [
  NOTIFICATION_TOURNAMENT,
  NOTIFICATION_MISSIONS,
  NOTIFICATION_SHOP,
];
/** Ids treated as unread in the read/unread mix. */
export const UNREAD_IDS: readonly string[] = [
  NOTIFICATION_TOURNAMENT.id,
  NOTIFICATION_MISSIONS.id,
];
/** Empty list. */
export const NOTIFICATIONS_EMPTY: readonly INotificationItem[] = [];
/** Edge case: very long title that must not break layout. */
export const NOTIFICATION_LONG_TITLE = makeNotification({
  id: 'notif-long-title',
  title: 'Thông báo rất dài '.repeat(20).trim(),
});
/** Long list for scroll/performance paths (cycles through every target). */
export const NOTIFICATIONS_LONG: readonly INotificationItem[] = Array.from(
  { length: 100 },
  (_, index) =>
    makeNotification({
      id: `notif-long-${index}`,
      title: `Thông báo số ${index + 1}`,
      timeLabel: `${index + 1} giờ trước`,
      target: TARGETS[index % TARGETS.length],
    }),
);
