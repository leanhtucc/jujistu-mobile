/**
 * Lựa chọn nhận thông báo đẩy và danh sách giải đã đăng ký topic, lưu trên máy (ADR-0024).
 * FCM không cho app hỏi lại đã đăng ký topic nào nên phải tự nhớ để còn huỷ.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { subscribeToEvent, unsubscribeFromEvent } from './push-messaging';

const ENABLED_KEY = 'notifications.pushEnabled';
const EVENTS_KEY = 'notifications.pushEventIds';

/** Người dùng đã bật nhận thông báo đẩy chưa; mặc định là chưa. */
export async function loadPushEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ENABLED_KEY)) === 'true';
  } catch {
    return false;
  }
}

/** Lưu lựa chọn nhận thông báo đẩy; lỗi ghi bị bỏ qua, lần mở sau người dùng chọn lại. */
export async function savePushEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(ENABLED_KEY, String(enabled)).catch(
    () => undefined,
  );
}

async function loadEventIds(): Promise<readonly string[]> {
  try {
    const value: unknown = JSON.parse(
      (await AsyncStorage.getItem(EVENTS_KEY)) ?? '[]',
    );
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

const saveEventIds = (ids: readonly string[]) =>
  AsyncStorage.setItem(EVENTS_KEY, JSON.stringify(ids)).catch(() => undefined);

/** Chạy `action` cho từng id, trả về các id bị lỗi. */
async function collectFailures(
  ids: readonly string[],
  action: (id: string) => Promise<void>,
): Promise<readonly string[]> {
  const failed = await Promise.all(
    ids.map(id =>
      action(id).then(
        () => null,
        () => id,
      ),
    ),
  );
  return failed.filter((id): id is string => id !== null);
}

async function applySubscriptions(wanted: readonly string[]): Promise<void> {
  const current = await loadEventIds();
  const added = wanted.filter(id => !current.includes(id));
  const removed = current.filter(id => !wanted.includes(id));
  if (!added.length && !removed.length) {
    return;
  }
  // Ghi trước khi đăng ký: app bị tắt giữa chừng thì SDK vẫn đăng ký tiếp, nên phải nhớ để còn huỷ được
  await saveEventIds([...current, ...added]);
  const [notAdded, notRemoved] = await Promise.all([
    collectFailures(added, subscribeToEvent),
    collectFailures(removed, unsubscribeFromEvent),
  ]);
  // Mục lỗi giữ trạng thái cũ để lần đồng bộ sau thử lại
  await saveEventIds([
    ...wanted.filter(id => !notAdded.includes(id)),
    ...notRemoved,
  ]);
}

// Các lần đồng bộ chạy nối tiếp để bật/tắt liên tục không ghi đè trạng thái của nhau
let queue: Promise<void> = Promise.resolve();

/** Đưa các topic đã đăng ký về đúng danh sách giải `eventIds`; rỗng là huỷ hết. */
export async function syncEventSubscriptions(
  eventIds: readonly string[],
): Promise<void> {
  queue = queue.then(() => applySubscriptions(eventIds));
  return queue;
}
