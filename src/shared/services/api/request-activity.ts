/**
 * Bộ đếm toàn cục các API request đang chạy, đưa vào React qua useSyncExternalStore.
 * http-client cập nhật theo từng request; nơi dùng có thể hiện loading overlay từ đây
 * và tạm ẩn overlay đó.
 */
import { useSyncExternalStore } from 'react';

let activeApiRequestCount = 0;
let apiLoadingOverlaySuppressionCount = 0;
const listeners = new Set<() => void>();

/** Báo cho mọi subscriber biết count hoặc trạng thái suppress đã đổi. */
function emitChange() {
  listeners.forEach(listener => {
    listener();
  });
}

/** Đánh dấu một request bắt đầu; trả về hàm `release` (gọi nhiều lần vẫn an toàn) để gọi khi request kết thúc. */
export function trackApiRequestActivity() {
  activeApiRequestCount += 1;
  emitChange();

  let released = false;

  return () => {
    if (released) {
      return;
    }

    released = true;
    activeApiRequestCount = Math.max(0, activeApiRequestCount - 1);
    emitChange();
  };
}

/** Số request đang chạy hiện tại. */
export function getActiveApiRequestCount() {
  return activeApiRequestCount;
}

/** Ẩn loading overlay cho tới khi gọi hàm trả về; các lần gọi được đếm cộng dồn. */
export function suppressApiLoadingOverlay() {
  apiLoadingOverlaySuppressionCount += 1;
  emitChange();

  let released = false;

  return () => {
    if (released) {
      return;
    }

    released = true;
    apiLoadingOverlaySuppressionCount = Math.max(
      0,
      apiLoadingOverlaySuppressionCount - 1,
    );
    emitChange();
  };
}

/** True khi còn ít nhất một suppression đang hoạt động. */
export function getIsApiLoadingOverlaySuppressed() {
  return apiLoadingOverlaySuppressionCount > 0;
}

/** Đăng ký nhận thay đổi count/suppression; trả về hàm huỷ đăng ký. */
export function subscribeToApiRequestActivity(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Hook React trả số request đang chạy. */
export function useActiveApiRequestCount() {
  return useSyncExternalStore(
    subscribeToApiRequestActivity,
    getActiveApiRequestCount,
    getActiveApiRequestCount,
  );
}

/** Hook React cho biết loading overlay hiện có đang bị ẩn không. */
export function useIsApiLoadingOverlaySuppressed() {
  return useSyncExternalStore(
    subscribeToApiRequestActivity,
    getIsApiLoadingOverlaySuppressed,
    getIsApiLoadingOverlaySuppressed,
  );
}
