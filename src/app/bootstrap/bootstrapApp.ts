import '@jujistu/shared/config/appConfig';
import { createLogger } from '@jujistu/shared/logger/logger';
import { tokenManager } from '@jujistu/shared/services/api';

const log = createLogger('Bootstrap');

// Cờ chặn bootstrap chạy lặp
let isBootstrapped = false;

/** Khởi tạo app một lần duy nhất; chỉ ghi log vì config đã được validate lúc import. */
export function bootstrapApp() {
  if (isBootstrapped) {
    return;
  }

  // Import module config ở đầu file đã validate môi trường trước khi chạy tới đây
  log.info('Application bootstrap initialized');
  isBootstrapped = true;
}

/**
 * Kiểm tra storage xem còn access token của phiên cũ không.
 * Trả về true nếu có token, false nếu không có hoặc đọc storage lỗi (lỗi chỉ được log).
 */
export async function restoreSession(): Promise<boolean> {
  try {
    // Đọc access token đã lưu; chỉ báo có/không, không xác thực token ở đây
    const token = await tokenManager.getAccessToken();
    log.info(token ? 'Existing session detected' : 'No stored session found');
    return Boolean(token);
  } catch (error) {
    log.error('Failed to restore session from storage', error);
    return false;
  }
}
