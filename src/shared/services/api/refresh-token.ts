import { createLogger } from '@jujistu/shared/logger/logger';

import { tokenManager } from './token-manager';

/**
 * Refresh access token kiểu single-flight: nhiều request cùng gặp 401 chỉ gửi MỘT request refresh,
 * các nơi gọi còn lại chờ chung một Promise.
 * Không làm ở đây: gọi endpoint refresh và quyết định retry request (auth feature và http-client).
 */

const log = createLogger('RefreshToken');

/**
 * Hàm gọi endpoint refresh của backend: nhận refresh token hiện tại, trả cặp token mới.
 * Do module API của feature auth truyền vào (không đặt trong shared) để tránh phụ thuộc vòng.
 */
type TRefreshFn = (
  refreshToken: string,
) => Promise<{ accessToken: string; refreshToken: string }>;

// Promise refresh đang chạy; null khi không có refresh nào đang diễn ra
let inflightRefresh: Promise<string> | null = null;

/**
 * Refresh token kiểu single-flight: các nơi gọi đồng thời dùng chung một request. Thất bại thì phiên
 * cục bộ bị xoá (đúng một lần, do chỉ có một lần refresh) và lỗi được ném lại cho mọi nơi đang chờ,
 * nên không có vòng retry.
 */
export async function refreshAccessToken(
  refreshFn: TRefreshFn,
): Promise<string> {
  // Đã có refresh đang chạy thì chờ kết quả của nó thay vì gửi thêm request
  if (inflightRefresh) {
    log.debug('Waiting for in-flight refresh');
    return inflightRefresh;
  }

  // Là nơi gọi đầu tiên: khởi chạy refresh và để các nơi gọi sau chờ chung; xong (thành công hay lỗi) thì mở khoá
  inflightRefresh = executeRefresh(refreshFn);

  try {
    return await inflightRefresh;
  } finally {
    inflightRefresh = null;
  }
}

/** Thực hiện một lần refresh: lấy refresh token, gọi `refreshFn`, lưu cặp token mới; lỗi thì xoá phiên. */
async function executeRefresh(refreshFn: TRefreshFn): Promise<string> {
  const currentRefreshToken = await tokenManager.getRefreshToken();

  // Không có refresh token thì không thể khôi phục: xoá phiên và báo lỗi
  if (!currentRefreshToken) {
    log.warn('No refresh token available — clearing session');
    await tokenManager.clearTokens();
    throw new Error('No refresh token available');
  }

  // Gọi backend, lưu token mới; bất kỳ lỗi nào cũng xoá phiên rồi ném lại
  try {
    const newTokens = await refreshFn(currentRefreshToken);
    await tokenManager.saveTokens(newTokens);
    log.info('Token refresh succeeded');
    return newTokens.accessToken;
  } catch (error) {
    log.error('Token refresh failed — clearing session');
    await tokenManager.clearTokens();
    throw error;
  }
}

/** Đặt lại trạng thái refresh đang chạy. Chỉ dùng cho test. */
export function resetRefreshState(): void {
  inflightRefresh = null;
}
