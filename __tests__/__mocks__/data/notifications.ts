/**
 * Notification test fixtures (test-only, never imported from src).
 * Wire data mirrors `GET /public/events` and `GET /public/events/:id/announcements`;
 * the items are what NotificationCenter receives after parsing.
 */
import type {
  INotificationItem,
  TNotificationTarget,
} from '../../../src/features/notifications/types/notification.types';

/** Time the tests treat as "now". */
export const NOTIFICATIONS_NOW = Date.parse('2026-12-22T10:00:00.000Z');

/** Builds one event as the server sends it. */
export const makeEventDto = (overrides: Record<string, unknown> = {}) => ({
  id: 41,
  name: 'Đại hội',
  status: 'ENDED',
  start_time: '2026-12-05T01:00:00.000Z',
  ...overrides,
});

/** Builds one announcement as the server sends it. */
export const makeAnnouncementDto = (
  overrides: Record<string, unknown> = {},
) => ({
  id: 'ann-1',
  event_id: 41,
  type: 'GENERAL',
  title: 'Lễ khai mạc',
  body: 'Bắt đầu lúc 07:30.',
  image_url: null,
  athlete_id: null,
  match_id: null,
  created_at: '2026-12-22T08:00:00.000Z',
  ...overrides,
});

/** One target of every TNotificationTarget variant, plus every tournament tab. */
export const TARGETS: readonly TNotificationTarget[] = [
  { type: 'tournament', tournamentId: '41', tab: 'Lịch thi đấu' },
  { type: 'tournament', tournamentId: '41', tab: 'Kết quả' },
  { type: 'tournament', tournamentId: '41' },
  { type: 'athlete', athleteId: '240' },
];

/** Builds a notification, overriding any field. */
export function makeNotification(
  overrides: Partial<INotificationItem> = {},
): INotificationItem {
  return {
    id: 'notif-fixture-1',
    icon: 'bellPhosphor',
    title: 'Họp chuyên môn trưởng đoàn',
    body: 'Họp lúc 15:00 tại phòng họp tầng 2.',
    eventName: 'Đại hội',
    createdAt: NOTIFICATIONS_NOW,
    target: TARGETS[2],
    ...overrides,
  };
}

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
      target: TARGETS[index % TARGETS.length],
    }),
);
