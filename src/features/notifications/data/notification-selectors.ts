// Hàm thuần của trung tâm thông báo: chọn giải cần tải, gộp danh sách, id đã đọc và nhãn thời gian.
import { formatDate } from '@jujistu/shared/utils/format-date';

import type {
  INotificationEvent,
  INotificationItem,
} from '../types/notification.types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const ENDED_EVENT_WINDOW = 30 * DAY;
const MAX_NOTIFICATIONS = 50;
// Lớn hơn nhiều số mục hiển thị để id của giải tạm tải lỗi không bị quên
const MAX_STORED_IDS = 500;

/** Giải đang và sắp diễn ra, cùng giải đã kết thúc nhưng bắt đầu trong 30 ngày qua (để còn thấy tin kết quả). */
export function selectNotificationEvents(
  events: readonly INotificationEvent[],
  now: number,
): readonly INotificationEvent[] {
  return events.filter(
    event => !event.isEnded || now - event.startsAt <= ENDED_EVENT_WINDOW,
  );
}

/** Gộp thông báo của các giải, mới nhất trước. */
export function mergeNotifications(
  lists: readonly (readonly INotificationItem[] | undefined)[],
): readonly INotificationItem[] {
  return lists
    .flatMap(list => list ?? [])
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Bỏ các tin đã xoá rồi mới giữ tối đa 50 mục, để xoá bớt thì tin cũ hơn hiện ra. */
export function selectVisibleNotifications(
  items: readonly INotificationItem[],
  hiddenIds: readonly string[],
): readonly INotificationItem[] {
  const hidden = new Set(hiddenIds);
  return items.filter(item => !hidden.has(item.id)).slice(0, MAX_NOTIFICATIONS);
}

/** Thêm `ids` vào đầu danh sách đã lưu; không có id mới thì trả lại đúng mảng cũ. */
export function addIds(
  savedIds: readonly string[],
  ids: readonly string[],
): readonly string[] {
  const known = new Set(savedIds);
  const added = ids.filter(id => !known.has(id));
  return added.length
    ? [...added, ...savedIds].slice(0, MAX_STORED_IDS)
    : savedIds;
}

/** Nhãn thời gian: tương đối trong 24 giờ đầu, sau đó là ngày `DD/MM/YYYY` theo giờ máy. */
export function formatTimeLabel(createdAt: number, now: number): string {
  if (!createdAt) {
    return '';
  }
  const elapsed = now - createdAt;
  if (elapsed < MINUTE) return 'Vừa xong';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} phút trước`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} giờ trước`;
  return formatDate(new Date(createdAt).toISOString());
}
