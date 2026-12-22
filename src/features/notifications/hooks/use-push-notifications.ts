/**
 * Hook thông báo đẩy: công tắc bật/tắt, đồng bộ topic theo giải và xử lý khi bấm thông báo.
 * Luồng: useNotifications -> usePushNotifications (file này) -> push-messaging và push-subscriptions.
 * Chỉ xin quyền khi người dùng tự bật công tắc.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { parsePushTarget } from '../services/notification-service';
import {
  hasPushPermission,
  isPushSupported,
  listenToPush,
  requestPushPermission,
} from '../services/push-messaging';
import {
  loadPushEnabled,
  savePushEnabled,
  syncEventSubscriptions,
} from '../services/push-subscriptions';
import type { TNotificationTarget } from '../types/notification.types';

export interface IUsePushNotificationsOptions {
  /** Khách không có chỗ tắt thông báo nên đăng xuất thì huỷ đăng ký, đăng nhập lại thì đăng ký lại. */
  readonly signedIn: boolean;
  /** Giải cần nhận tin; `undefined` khi danh sách giải chưa tải xong. */
  readonly eventIds: readonly string[] | undefined;
  readonly onReceived: () => void;
  readonly onOpen?: (target: TNotificationTarget) => void;
}

export interface IPushNotifications {
  /** Máy không hỗ trợ thì ẩn công tắc. */
  readonly isSupported: boolean;
  readonly isEnabled: boolean;
  /** Người dùng vừa bật nhưng hệ điều hành từ chối quyền; phải mở Cài đặt để cấp lại. */
  readonly isBlocked: boolean;
  readonly setEnabled: (enabled: boolean) => void;
}

/** Trạng thái và công tắc thông báo đẩy của ban tổ chức. */
export function usePushNotifications({
  signedIn,
  eventIds,
  onReceived,
  onOpen,
}: IUsePushNotificationsOptions): IPushNotifications {
  const isSupported = isPushSupported();
  // null khi chưa đọc xong lựa chọn đã lưu: chưa được đăng ký hay huỷ gì
  const [isEnabled, setIsEnabled] = useState<boolean | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  // Quyền có thể đã bị thu hồi trong Cài đặt từ lần mở trước, khi đó công tắc hiện là tắt
  useEffect(() => {
    if (!isSupported) {
      return undefined;
    }
    let mounted = true;
    Promise.all([loadPushEnabled(), hasPushPermission()])
      .then(([saved, granted]) => {
        // Người dùng đã kịp bấm công tắc thì giữ lựa chọn mới
        if (mounted) setIsEnabled(current => current ?? (saved && granted));
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [isSupported]);

  // Đồng bộ topic; khoá chuỗi để mảng mới cùng nội dung không chạy lại
  const eventKey = eventIds?.join(',');
  useEffect(() => {
    if (isEnabled === null) {
      return;
    }
    if (!isEnabled || !signedIn) {
      syncEventSubscriptions([]);
    } else if (eventKey !== undefined) {
      syncEventSubscriptions(eventKey ? eventKey.split(',') : []);
    }
  }, [eventKey, isEnabled, signedIn]);

  // Listener gắn một lần, đọc callback mới nhất qua ref để không bỏ lỡ thông báo khi render lại
  const callbacks = useRef({ onReceived, onOpen });
  useEffect(() => {
    callbacks.current = { onReceived, onOpen };
  }, [onOpen, onReceived]);
  useEffect(
    () =>
      listenToPush({
        onReceived: () => callbacks.current.onReceived(),
        onOpened: data => {
          const target = parsePushTarget(data);
          if (target) callbacks.current.onOpen?.(target);
        },
      }),
    [],
  );

  const setEnabled = useCallback(async (enabled: boolean) => {
    const granted =
      enabled && (await requestPushPermission().catch(() => false));
    setIsBlocked(enabled && !granted);
    setIsEnabled(granted);
    await savePushEnabled(granted);
  }, []);

  return { isSupported, isEnabled: isEnabled === true, isBlocked, setEnabled };
}
