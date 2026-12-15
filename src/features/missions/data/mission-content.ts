import type { TIconName } from '@jujistu/ui';

import type { TMissionAction, TMissionTab } from '../types/mission.types';

/**
 * Nội dung cố định và icon của màn nhiệm vụ. Nhiệm vụ, tiến độ, chuỗi đăng nhập và ví
 * lấy từ identity service (mission-service).
 */

export const MISSION_TABS: readonly {
  readonly key: TMissionTab;
  readonly label: string;
}[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: 'week', label: 'Tuần này' },
];

/** Tên icon từ server là text tự do nên app tự chọn icon theo từng action. */
export const MISSION_ACTION_ICONS: Record<TMissionAction, TIconName> = {
  LOGIN: 'calendarCheck',
  WATCH_VIDEO: 'playCirclePhosphor',
  WATCH_LIVE: 'youtubeLogo',
  READ_RULES: 'medal',
  VIEW_ATHLETE: 'path',
  BUY_PRODUCT: 'storefront',
};

/** Các action có nội dung ở màn khác; những action còn lại được tính ngay khi bấm. */
export const MISSION_OPENABLE_ACTIONS: readonly TMissionAction[] = [
  'WATCH_VIDEO',
  'VIEW_ATHLETE',
  'BUY_PRODUCT',
];
