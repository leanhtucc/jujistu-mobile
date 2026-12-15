/**
 * Báo một bước nhiệm vụ ngay nơi nó xảy ra (mở hồ sơ vận động viên, xem video).
 * Fire-and-forget: lỗi, người dùng chưa đăng nhập hay nhiệm vụ đã xong đều không hiện ra cho người xem.
 * Nằm ở shared vì các feature khác không được import feature missions.
 */
import { QueryClientContext } from '@tanstack/react-query';
import { useContext, useEffect } from 'react';

import {
  apiRequest,
  MISSION_API_PATHS,
  SKIP_UNAUTHORIZED_HANDLER_HEADER,
  tokenManager,
} from '../services/api';

export type TTrackedMissionAction =
  | 'WATCH_VIDEO'
  | 'VIEW_ATHLETE'
  | 'WATCH_LIVE';

const QUIET = { [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true' };

/** Gửi `ref` cho mọi nhiệm vụ client-tracked đang mở của `action`; trả true nếu có ít nhất một bước được tính. */
export async function trackMission(
  action: TTrackedMissionAction,
  ref: string,
): Promise<boolean> {
  // Chưa đăng nhập thì không có nhiệm vụ để báo
  if (!(await tokenManager.getAccessToken())) {
    return false;
  }
  // Server chỉ nhận ref gồm [A-Za-z0-9_.:-], tối đa 64 ký tự nên làm sạch trước khi gửi
  const safeRef = ref.replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 64);
  // Với từng kỳ nhiệm vụ: lấy danh sách, lọc nhiệm vụ client-tracked còn IN_PROGRESS khớp action, rồi báo tiến độ.
  // Header QUIET bỏ qua unauthorized handler của http-client: tracking im lặng, không kéo theo xử lý phiên khi gặp 401
  let counted = false;
  for (const period of ['DAILY', 'WEEKLY']) {
    const list = await apiRequest<{ items?: Record<string, unknown>[] }>(
      `${MISSION_API_PATHS.missions}?period=${period}`,
      { method: 'GET', headers: QUIET },
    );
    const open = (list?.items ?? []).filter(
      item =>
        item.action === action &&
        item.tracking === 'CLIENT' &&
        item.status === 'IN_PROGRESS' &&
        typeof item.code === 'string',
    );
    for (const item of open) {
      await apiRequest(MISSION_API_PATHS.progress(item.code as string), {
        method: 'POST',
        body: { ref: safeRef },
        headers: QUIET,
      });
      counted = true;
    }
  }
  return counted;
}

/**
 * Tính một bước của `action` sau khi nội dung hiển thị đủ `delayMs`; rời màn sớm hơn thì không tính.
 * `ref` null (nội dung chưa tải xong) thì chờ.
 */
export function useTrackMission(
  action: TTrackedMissionAction,
  ref: string | null,
  delayMs = 0,
): void {
  // Dùng context trực tiếp để không lỗi khi hook chạy ngoài QueryClientProvider
  const queryClient = useContext(QueryClientContext);
  useEffect(() => {
    if (!ref) {
      return undefined;
    }
    // Hẹn giờ báo tiến độ; cleanup huỷ timer nếu người dùng rời màn trước hạn
    const timer = setTimeout(() => {
      trackMission(action, ref)
        .then(counted => {
          // Có bước được tính thì làm mới cache missions để UI thấy tiến độ mới
          if (counted) {
            queryClient?.invalidateQueries({ queryKey: ['missions'] });
          }
        })
        .catch(() => undefined);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [action, delayMs, queryClient, ref]);
}
