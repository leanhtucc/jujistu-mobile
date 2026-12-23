/**
 * Service của feature notifications: thông báo công khai của ban tổ chức (không cần đăng nhập).
 * Luồng: useNotifications -> service này -> apiRequest. API chỉ trả thông báo theo từng giải,
 * nên việc chọn giải và gộp danh sách nằm ở hook và `data/notification-selectors.ts`.
 */
import { apiRequest, TOURNAMENT_API_PATHS } from '@jujistu/shared/services/api';
import type { TIconName } from '@jujistu/ui';

import type {
  INotificationEvent,
  INotificationItem,
  TNotificationTarget,
} from '../types/notification.types';

type TWire = Record<string, unknown>;

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

const records = (value: unknown, label: string): readonly TWire[] => {
  if (!Array.isArray(value)) {
    throw new Error(`Malformed ${label}: expected an array.`);
  }
  return value.filter(
    (item): item is TWire => typeof item === 'object' && item !== null,
  );
};

// Icon theo loại thông báo; loại lạ dùng chuông
const ICONS: Record<string, TIconName> = {
  SCHEDULE: 'calendarCheck',
  RESULT: 'medal',
};

/** Đích khi bấm: tin về riêng một VĐV mở hồ sơ VĐV, còn lại mở giải ở tab hợp với loại tin. */
function resolveTarget(item: TWire, eventId: string): TNotificationTarget {
  if (item.athlete_id != null && item.match_id == null) {
    return { type: 'athlete', athleteId: String(item.athlete_id) };
  }
  const tab =
    item.type === 'SCHEDULE'
      ? 'Lịch thi đấu'
      : item.type === 'RESULT'
      ? 'Kết quả'
      : undefined;
  return { type: 'tournament', tournamentId: eventId, tab };
}

/**
 * Đích của một thông báo đẩy. Payload FCM chỉ có chuỗi (`event_id`, `athlete_id`, `match_id`, `type`)
 * nên chuỗi rỗng nghĩa là không có; thiếu `event_id` thì trả null và chỉ mở app.
 */
export function parsePushTarget(data: TWire): TNotificationTarget | null {
  const eventId = text(data.event_id);
  return eventId
    ? resolveTarget(
        {
          type: data.type,
          athlete_id: text(data.athlete_id) || null,
          match_id: text(data.match_id) || null,
        },
        eventId,
      )
    : null;
}

/** Đổi `GET /public/events` thành danh sách giải có thể có thông báo. */
export function parseNotificationEvents(
  value: unknown,
): readonly INotificationEvent[] {
  return records(value, 'event list').map(event => ({
    id: String(event.id),
    name: text(event.name),
    isEnded: event.status === 'ENDED',
    startsAt: Date.parse(text(event.start_time)) || 0,
  }));
}

/** Đổi `GET /public/events/:id/announcements` thành các mục thông báo của giải đó. */
export function parseAnnouncements(
  value: unknown,
  event: INotificationEvent,
): readonly INotificationItem[] {
  return records(value, 'announcement list').map(item => ({
    id: String(item.id),
    icon: ICONS[text(item.type)] ?? 'bellPhosphor',
    title: text(item.title),
    body: text(item.body),
    eventName: event.name,
    createdAt: Date.parse(text(item.created_at)) || 0,
    target: resolveTarget(item, event.id),
  }));
}

/** Mọi giải công khai, dùng để biết cần tải thông báo của giải nào. */
export async function listNotificationEventsApi(
  signal?: AbortSignal,
): Promise<readonly INotificationEvent[]> {
  return parseNotificationEvents(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.events, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

/** Thông báo của một giải. */
export async function listAnnouncementsApi(
  event: INotificationEvent,
  signal?: AbortSignal,
): Promise<readonly INotificationItem[]> {
  return parseAnnouncements(
    await apiRequest<unknown>(TOURNAMENT_API_PATHS.announcements(event.id), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
    event,
  );
}
