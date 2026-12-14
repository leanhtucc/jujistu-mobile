import { useCallback, useState } from 'react';

import { NOTIFICATIONS } from '../data/notification-content';
import type {
  NotificationItem,
  NotificationTarget,
} from '../types/notification.types';

export interface UseNotificationsResult {
  readonly items: readonly NotificationItem[];
  readonly hasUnread: boolean;
  readonly isOpen: boolean;
  /** Mở trung tâm thông báo và đánh dấu tất cả đã đọc. */
  readonly open: () => void;
  readonly close: () => void;
  /** Đóng trung tâm thông báo và báo thông báo dẫn tới đâu. */
  readonly select: (
    item: NotificationItem,
    onNavigate?: (target: NotificationTarget) => void,
  ) => void;
}

/**
 * Hook trạng thái mở/đóng của trung tâm thông báo. `hasUnread` bắt đầu là true và được xoá khi `open`;
 * `select` đóng trung tâm và báo đích đến để app shell điều hướng.
 */
export function useNotifications(): UseNotificationsResult {
  // Trạng thái mở và cờ chưa đọc; danh sách lấy từ dữ liệu tĩnh (chưa có API)
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);

  // Mở trung tâm và xoá chấm chưa đọc
  const open = useCallback(() => {
    setIsOpen(true);
    setHasUnread(false);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  // Chọn thông báo: đóng trung tâm rồi để app shell điều hướng theo `item.target`
  const select = useCallback(
    (
      item: NotificationItem,
      onNavigate?: (target: NotificationTarget) => void,
    ) => {
      setIsOpen(false);
      onNavigate?.(item.target);
    },
    [],
  );

  return { items: NOTIFICATIONS, hasUnread, isOpen, open, close, select };
}
