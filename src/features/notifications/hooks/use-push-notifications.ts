/**
 * Hook thông báo đẩy: công tắc chung, chọn riêng từng giải, đồng bộ topic và xử lý khi bấm thông báo.
 * Luồng: useNotifications -> usePushNotifications (file này) -> push-messaging và push-subscriptions.
 * Chưa chọn riêng giải nào thì nhận tin của tất cả giải; chỉ xin quyền khi người dùng tự bật.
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
  loadSelectedEventIds,
  savePushEnabled,
  saveSelectedEventIds,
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

/** Một giải: `all` là nhận chung cùng mọi giải, `on` là được chọn riêng, `off` là không nhận. */
export type TEventPushState = 'all' | 'on' | 'off';

export interface IPushNotifications {
  /** Máy không hỗ trợ thì ẩn công tắc. */
  readonly isSupported: boolean;
  readonly isEnabled: boolean;
  /** Người dùng vừa bật nhưng hệ điều hành từ chối quyền; phải mở Cài đặt để cấp lại. */
  readonly isBlocked: boolean;
  readonly setEnabled: (enabled: boolean) => void;
  /** Số giải chọn riêng còn trong danh sách; null khi đang nhận tin của tất cả giải. */
  readonly selectedCount: number | null;
  readonly getEventState: (eventId: string) => TEventPushState;
  /** Chọn riêng hoặc bỏ chọn một giải; bỏ giải cuối cùng thì tắt hẳn thông báo đẩy. */
  readonly toggleEvent: (eventId: string) => void;
  /** Bỏ các lựa chọn riêng, quay về nhận tin của tất cả giải. */
  readonly selectAllEvents: () => void;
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
  const [selectedIds, setSelectedIds] = useState<readonly string[] | null>(
    null,
  );
  const [isBlocked, setIsBlocked] = useState(false);

  // Quyền có thể đã bị thu hồi trong Cài đặt từ lần mở trước, khi đó công tắc hiện là tắt
  useEffect(() => {
    if (!isSupported) {
      return undefined;
    }
    let mounted = true;
    Promise.all([
      loadPushEnabled(),
      hasPushPermission(),
      loadSelectedEventIds(),
    ])
      .then(([saved, granted, selected]) => {
        if (!mounted) return;
        setSelectedIds(selected);
        // Người dùng đã kịp bấm công tắc thì giữ lựa chọn mới
        setIsEnabled(current => current ?? (saved && granted));
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [isSupported]);

  // Đồng bộ topic; khoá chuỗi để mảng mới cùng nội dung không chạy lại
  const activeSelected = eventIds
    ? selectedIds?.filter(id => eventIds.includes(id))
    : selectedIds;
  const eventKey =
    eventIds &&
    selectedIds &&
    (selectedIds.length
      ? eventIds.filter(id => selectedIds.includes(id))
      : eventIds
    ).join(',');
  useEffect(() => {
    if (isEnabled === null) {
      return;
    }
    if (!isEnabled || !signedIn) {
      syncEventSubscriptions([]);
    } else if (typeof eventKey === 'string') {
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

  const getEventState = (eventId: string): TEventPushState => {
    if (!isEnabled || !selectedIds) return 'off';
    if (!selectedIds.length) return 'all';
    return selectedIds.includes(eventId) ? 'on' : 'off';
  };

  const toggleEvent = async (eventId: string) => {
    // Chưa đọc xong lựa chọn đã lưu thì chưa được ghi đè
    if (!selectedIds) return;
    // Bỏ luôn các giải cũ không còn trong danh sách
    const others = (activeSelected ?? []).filter(id => id !== eventId);
    if (getEventState(eventId) === 'on') {
      setSelectedIds(others);
      if (!others.length) setIsEnabled(false);
      await saveSelectedEventIds(others);
      if (!others.length) await savePushEnabled(false);
      return;
    }
    const granted =
      isEnabled || (await requestPushPermission().catch(() => false));
    setIsBlocked(!granted);
    if (!granted) return;
    const next = [...others, eventId];
    setSelectedIds(next);
    setIsEnabled(true);
    // Giải vừa tạo chưa có trong danh sách thì tải lại, nếu không sẽ chưa đăng ký được topic
    if (eventIds && !eventIds.includes(eventId)) callbacks.current.onReceived();
    await saveSelectedEventIds(next);
    await savePushEnabled(true);
  };

  const selectAllEvents = () => {
    setSelectedIds([]);
    saveSelectedEventIds([]);
  };

  return {
    isSupported,
    isEnabled: isEnabled === true,
    isBlocked,
    setEnabled,
    selectedCount: selectedIds?.length ? activeSelected?.length ?? 0 : null,
    getEventState,
    toggleEvent,
    selectAllEvents,
  };
}
