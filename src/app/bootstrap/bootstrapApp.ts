import '@jujistu/shared/config/appConfig';
import { createLogger } from '@jujistu/shared/logger/logger';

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
