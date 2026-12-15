import type { TIconName } from '@jujistu/ui';

export type TMissionTab = 'today' | 'week';

/**
 * Nhiệm vụ `pending` do hệ thống ghi nhận nên không có nút hành động.
 */
export type TMissionStatus = 'todo' | 'claimable' | 'claimed' | 'pending';

export interface IMissionDefinition {
  readonly id: string;
  readonly icon: TIconName;
  readonly title: string;
  /** Số Xu được cộng khi nhận thưởng. */
  readonly reward: number;
  /** Số bước cần để hoàn thành; `0` nghĩa là hệ thống tự ghi nhận. */
  readonly target: number;
}

export interface IMissionProgress {
  readonly progress: number;
  readonly status: TMissionStatus;
  /** True khi nội dung nhiệm vụ đang được mở. */
  readonly busy: boolean;
}

export interface IMissionRowModel extends IMissionDefinition {
  readonly progress: number;
  readonly status: TMissionStatus;
  readonly busy: boolean;
  /** Chỉ hiện tiến độ với nhiệm vụ nhiều bước. */
  readonly showProgress: boolean;
  readonly fraction: number;
  readonly progressLabel: string;
}

export type TStreakDayState = 'done' | 'today' | 'locked';

export interface IStreakDay {
  readonly index: number;
  readonly reward: number;
  readonly state: TStreakDayState;
  readonly isFinal: boolean;
}

export interface IMissionToast {
  readonly message: string;
  /** Đổi sau mỗi toast để các thông báo trùng nội dung vẫn kích hoạt lại. */
  readonly key: number;
}

export type TMissionAction =
  | 'LOGIN'
  | 'WATCH_VIDEO'
  | 'WATCH_LIVE'
  | 'READ_RULES'
  | 'VIEW_ATHLETE'
  | 'BUY_PRODUCT';

/** Nhiệm vụ do identity service trả về, kèm tiến độ của người dùng. */
export interface IRemoteMission {
  readonly code: string;
  readonly title: string;
  readonly reward: number;
  readonly target: number;
  readonly action: TMissionAction;
  /** Do server tự đếm (đăng nhập, mua hàng) nên dòng không có nút hành động. */
  readonly systemTracked: boolean;
  readonly progress: number;
  readonly status: 'IN_PROGRESS' | 'CLAIMABLE' | 'CLAIMED';
}

export interface IMissionList {
  /** Thời điểm ISO tiến độ của kỳ được đặt lại. */
  readonly resetsAt: string;
  readonly done: number;
  readonly total: number;
  /** Số đã nhận / tổng của cả tuần; không có ở server cũ chưa có tổng kết tuần. */
  readonly weekDone?: number;
  readonly weekTotal?: number;
  readonly items: readonly IRemoteMission[];
}

export interface IWalletInfo {
  readonly balance: number;
}

export interface IStreakInfo {
  /** Số ngày đã nhận trong chuỗi hiện tại. */
  readonly day: number;
  readonly claimedToday: boolean;
  readonly rewards: readonly number[];
}
