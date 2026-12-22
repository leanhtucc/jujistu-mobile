/**
 * Cầu nối Firebase Cloud Messaging trên Android (ADR-0024).
 * Luồng: usePushNotifications / push-subscriptions -> file này -> @react-native-firebase/messaging.
 * Bản build không có `google-services.json` thì `isPushSupported` trả false và không hàm nào khác được gọi.
 */
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  setBackgroundMessageHandler,
  subscribeToTopic,
  unsubscribeFromTopic,
} from '@react-native-firebase/messaging';
import { PermissionsAndroid, Platform } from 'react-native';

import type { IPushListeners } from './push-messaging';

// Android 13 (API 33) trở lên mới phải xin quyền hiện thông báo
const NEEDS_PERMISSION = Number(Platform.Version) >= 33;
const PERMISSION = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;

// Tên topic theo quy ước với backend
const eventTopic = (eventId: string) => `event_${eventId}`;

/** Lấy Firebase Messaging; ném lỗi (trả null) khi bản build không có cấu hình Firebase. */
function findMessaging() {
  try {
    return getMessaging();
  } catch {
    return null;
  }
}

const messaging = findMessaging();

// Thư viện yêu cầu đăng ký handler nền ngay khi nạp bundle. Hệ điều hành đã tự hiện thông báo
// nên không cần làm gì thêm ở đây.
if (messaging) {
  setBackgroundMessageHandler(messaging, async () => undefined);
}

/** Bản build này có cấu hình Firebase hay không. */
export function isPushSupported(): boolean {
  return messaging !== null;
}

/** Quyền hiện thông báo đã được cấp chưa; không hỏi người dùng. */
export async function hasPushPermission(): Promise<boolean> {
  return !NEEDS_PERMISSION || PermissionsAndroid.check(PERMISSION);
}

/** Xin quyền hiện thông báo; trả về true khi được cấp. */
export async function requestPushPermission(): Promise<boolean> {
  return (
    !NEEDS_PERMISSION ||
    (await PermissionsAndroid.request(PERMISSION)) ===
      PermissionsAndroid.RESULTS.GRANTED
  );
}

/** Đăng ký nhận thông báo của một giải. */
export async function subscribeToEvent(eventId: string): Promise<void> {
  await subscribeToTopic(getMessaging(), eventTopic(eventId));
}

/** Huỷ nhận thông báo của một giải. */
export async function unsubscribeFromEvent(eventId: string): Promise<void> {
  await unsubscribeFromTopic(getMessaging(), eventTopic(eventId));
}

/** Nghe thông báo đẩy; trả về hàm huỷ. */
export function listenToPush({
  onReceived,
  onOpened,
}: IPushListeners): () => void {
  if (!messaging) {
    return () => undefined;
  }
  let active = true;
  // Thông báo đã khởi động app từ trạng thái tắt hẳn
  getInitialNotification(messaging)
    .then(message => {
      if (active && message) onOpened(message.data ?? {});
    })
    .catch(() => undefined);
  const stopReceived = onMessage(messaging, () => onReceived());
  // Thông báo đưa app từ nền trở lại
  const stopOpened = onNotificationOpenedApp(messaging, message =>
    onOpened(message.data ?? {}),
  );
  return () => {
    active = false;
    stopReceived();
    stopOpened();
  };
}
