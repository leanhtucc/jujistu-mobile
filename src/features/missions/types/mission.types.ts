import type { IconName } from '@jujistu/ui';

export type MissionTab = 'today' | 'week';

/**
 * `pending` missions are recorded by the system and have no action button.
 */
export type MissionStatus = 'todo' | 'claimable' | 'claimed' | 'pending';

export interface MissionDefinition {
  readonly id: string;
  readonly icon: IconName;
  readonly title: string;
  /** Coins granted when the reward is claimed. */
  readonly reward: number;
  /** Steps required to complete; `0` means the system records it. */
  readonly target: number;
}

export interface MissionProgress {
  readonly progress: number;
  readonly status: MissionStatus;
  /** True while the mission's content is being opened. */
  readonly busy: boolean;
}

export interface MissionRowModel extends MissionDefinition {
  readonly progress: number;
  readonly status: MissionStatus;
  readonly busy: boolean;
  /** Progress is only shown for multi-step missions. */
  readonly showProgress: boolean;
  readonly fraction: number;
  readonly progressLabel: string;
}

export type StreakDayState = 'done' | 'today' | 'locked';

export interface StreakDay {
  readonly index: number;
  readonly reward: number;
  readonly state: StreakDayState;
  readonly isFinal: boolean;
}

export interface MissionToast {
  readonly message: string;
  /** Changes on every toast so identical messages still re-trigger. */
  readonly key: number;
}

export type MissionAction =
  | 'LOGIN'
  | 'WATCH_VIDEO'
  | 'WATCH_LIVE'
  | 'READ_RULES'
  | 'VIEW_ATHLETE'
  | 'BUY_PRODUCT';

/** A mission as the identity service returns it, with the fan's progress. */
export interface RemoteMission {
  readonly code: string;
  readonly title: string;
  readonly reward: number;
  readonly target: number;
  readonly action: MissionAction;
  /** Counted by the server (login, purchase), so the row has no action button. */
  readonly systemTracked: boolean;
  readonly progress: number;
  readonly status: 'IN_PROGRESS' | 'CLAIMABLE' | 'CLAIMED';
}

export interface MissionList {
  /** ISO time the period's progress resets. */
  readonly resetsAt: string;
  readonly done: number;
  readonly total: number;
  /** Whole-week claimed / total; absent on servers that predate the week summary. */
  readonly weekDone?: number;
  readonly weekTotal?: number;
  readonly items: readonly RemoteMission[];
}

export interface WalletInfo {
  readonly balance: number;
}

export interface StreakInfo {
  /** Days already claimed in the current run. */
  readonly day: number;
  readonly claimedToday: boolean;
  readonly rewards: readonly number[];
}
