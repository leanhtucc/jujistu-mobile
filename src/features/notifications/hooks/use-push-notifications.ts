/**
 * Hook thông báo đẩy: theo dõi từng giải, đồng bộ topic và xử lý khi bấm thông báo.
 * Luồng: useNotifications -> usePushNotifications (file này) -> push-messaging và push-subscriptions.
 * Chỉ nhận tin của giải đang theo dõi; chỉ xin quyền khi người dùng bấm theo dõi.
 */
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { parsePushTarget } from '../services/notification-service';
import {
  hasPushPermission,
  isPushSupported,
  listenToPush,
  requestPushPermission,
} from '../services/push-messaging';
import {
  loadFollowedEventIds,
  saveFollowedEventIds,
  syncEventSubscriptions,
} from '../services/push-subscriptions';
import type { TNotificationTarget } from '../types/notification.types';

export interface IUsePushNotificationsOptions {
  /** Khách không có nút bỏ theo dõi nên đăng xuất thì huỷ đăng ký, đăng nhập lại thì đăng ký lại. */
  readonly signedIn: boolean;
  /** Các giải còn có thể có tin; `undefined` khi danh sách giải chưa tải xong. */
  readonly eventIds: readonly string[] | undefined;
  readonly onReceived: () => void;
  readonly onOpen?: (target: TNotificationTarget) => void;
}

export interface IPushNotifications {
  /** Máy không hỗ trợ thì ẩn mọi nút theo dõi. */
  readonly isSupported: boolean;
  /** Hệ điều hành đang chặn: vừa từ chối quyền, hoặc đang theo dõi giải mà quyền bị thu hồi. */
  readonly isBlocked: boolean;
  /** Số giải đang theo dõi còn có thể có tin. */
  readonly followedCount: number;
  readonly isFollowing: (eventId: string) => boolean;
  /** Theo dõi (xin quyền nếu chưa có) hoặc bỏ theo dõi một giải. */
  readonly toggleFollow: (eventId: string) => void;
  readonly unfollowAll: () => void;
}

/** Theo dõi giải và nhận thông báo đẩy của ban tổ chức. */
export function usePushNotifications({
  signedIn,
  eventIds,
  onReceived,
  onOpen,
}: IUsePushNotificationsOptions): IPushNotifications {
  const isSupported = isPushSupported();
  // null khi chưa đọc xong từ máy: chưa được đăng ký hay huỷ gì
  const [followedIds, setFollowedIds] = useState<readonly string[] | null>(
    null,
  );
  const [isGranted, setIsGranted] = useState<boolean | null>(null);
  const [isDenied, setIsDenied] = useState(false);

  // Đọc giải đang theo dõi một lần; quyền thì đọc lại mỗi khi quay về app vì có thể vừa đổi trong Cài đặt
  useEffect(() => {
    if (!isSupported) {
      return undefined;
    }
    let mounted = true;
    const checkPermission = () =>
      hasPushPermission()
        .then(granted => {
          if (mounted) setIsGranted(granted);
        })
        .catch(() => undefined);
    loadFollowedEventIds().then(ids => {
      if (mounted) setFollowedIds(ids);
    });
    checkPermission();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') checkPermission();
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [isSupported]);

  // Đồng bộ topic; khoá chuỗi để mảng mới cùng nội dung không chạy lại
  const activeFollowed = eventIds
    ? followedIds?.filter(id => eventIds.includes(id))
    : followedIds;
  const topicKey = eventIds && activeFollowed?.join(',');
  useEffect(() => {
    if (isGranted === null) {
      return;
    }
    if (!isGranted || !signedIn) {
      syncEventSubscriptions([]);
    } else if (topicKey !== undefined) {
      syncEventSubscriptions(topicKey ? topicKey.split(',') : []);
    }
  }, [isGranted, signedIn, topicKey]);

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

  const saveFollowed = (ids: readonly string[]) => {
    setFollowedIds(ids);
    saveFollowedEventIds(ids);
  };

  const isFollowing = (eventId: string) =>
    followedIds?.includes(eventId) ?? false;

  const toggleFollow = async (eventId: string) => {
    // Chưa đọc xong giải đang theo dõi thì chưa được ghi đè
    if (!followedIds) return;
    // Bỏ luôn các giải cũ không còn trong danh sách
    const others = (activeFollowed ?? []).filter(id => id !== eventId);
    if (isFollowing(eventId)) {
      saveFollowed(others);
      return;
    }
    const granted = await requestPushPermission().catch(() => false);
    setIsGranted(granted);
    setIsDenied(!granted);
    if (!granted) return;
    saveFollowed([...others, eventId]);
    // Giải vừa tạo chưa có trong danh sách thì tải lại, nếu không sẽ chưa đăng ký được topic
    if (eventIds && !eventIds.includes(eventId)) callbacks.current.onReceived();
  };

  const followedCount = activeFollowed?.length ?? 0;
  return {
    isSupported,
    isBlocked: isGranted === false && (isDenied || followedCount > 0),
    followedCount,
    isFollowing,
    toggleFollow,
    unfollowAll: () => saveFollowed([]),
  };
}
