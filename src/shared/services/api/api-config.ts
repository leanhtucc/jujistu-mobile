import { appConfig } from '@jujistu/shared/config/appConfig';

/**
 * Trả về API base URL của môi trường hiện tại, hoặc `null` nếu chưa cấu hình.
 * Nơi gọi phải tự xử lý `null`, không được tự bịa URL mặc định.
 */
export function getApiBaseUrl(): string | null {
  return appConfig.apiBaseUrl;
}

/**
 * Timeout mặc định của request (ms). Mạng di động kém ổn định hơn desktop nên 30 giây vừa đủ
 * cho mạng chậm mà không bắt người dùng chờ vô hạn.
 */
export const API_TIMEOUT_MS = 30_000;
