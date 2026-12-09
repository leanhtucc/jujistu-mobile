import type { IconName } from '@jujistu/ui';

import type { MissionAction, MissionTab } from '../types/mission.types';

/**
 * Fixed copy and icons of the missions screen. Missions, progress, streak and wallet come
 * from the identity service (mission-service).
 */

export const MISSION_TABS: readonly {
  readonly key: MissionTab;
  readonly label: string;
}[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: 'week', label: 'Tuần này' },
];

/** The server's icon name is free text, so the app picks its own icon per action. */
export const MISSION_ACTION_ICONS: Record<MissionAction, IconName> = {
  LOGIN: 'calendarCheck',
  WATCH_VIDEO: 'playCirclePhosphor',
  WATCH_LIVE: 'youtubeLogo',
  READ_RULES: 'medal',
  VIEW_ATHLETE: 'path',
  BUY_PRODUCT: 'storefront',
};

/** Actions whose content lives on another screen; the rest are counted when pressed. */
export const MISSION_OPENABLE_ACTIONS: readonly MissionAction[] = [
  'WATCH_VIDEO',
  'VIEW_ATHLETE',
  'BUY_PRODUCT',
];
