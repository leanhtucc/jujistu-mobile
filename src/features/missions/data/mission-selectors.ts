import { MISSION_ACTION_ICONS } from './mission-content';
import type {
  IMissionDefinition,
  IMissionProgress,
  IMissionRowModel,
  TMissionStatus,
  IRemoteMission,
  IStreakDay,
} from '../types/mission.types';

/** Định dạng số kiểu Việt Nam, ngăn nghìn bằng dấu chấm (`12.500`), không dùng `Intl`. */
export function formatCoins(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Nhãn đếm ngược dạng `HH:MM:SS`. */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return [
    Math.floor(seconds / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60,
  ]
    .map(part => String(part).padStart(2, '0'))
    .join(':');
}

/** Ghép định nghĩa nhiệm vụ với tiến độ thành các dòng hiển thị; chưa có tiến độ thì coi là `todo`. */
export function buildMissionRows(
  definitions: readonly IMissionDefinition[],
  progress: Readonly<Record<string, IMissionProgress>>,
): readonly IMissionRowModel[] {
  return definitions.map(definition => {
    const state = progress[definition.id] ?? {
      progress: 0,
      status: 'todo' as const,
      busy: false,
    };
    // Chỉ nhiệm vụ nhiều bước mới hiện thanh tiến độ
    const showProgress = definition.target > 1;

    return {
      ...definition,
      progress: state.progress,
      status: state.status,
      busy: state.busy,
      showProgress,
      fraction: definition.target > 0 ? state.progress / definition.target : 0,
      progressLabel: `${state.progress}/${definition.target}`,
    };
  });
}

/** Tách nhiệm vụ từ server thành định nghĩa và tiến độ của người hâm mộ. */
export function fromRemoteMission(mission: IRemoteMission): {
  definition: IMissionDefinition;
  progress: IMissionProgress;
} {
  // Đổi status của server sang status của app; nhiệm vụ do hệ thống ghi nhận thì là `pending`
  const status: TMissionStatus =
    mission.status === 'CLAIMED'
      ? 'claimed'
      : mission.status === 'CLAIMABLE'
      ? 'claimable'
      : mission.systemTracked
      ? 'pending'
      : 'todo';
  return {
    definition: {
      id: mission.code,
      icon: MISSION_ACTION_ICONS[mission.action] ?? 'target',
      title: mission.title,
      reward: mission.reward,
      target: mission.target,
    },
    progress: { progress: mission.progress, status, busy: false },
  };
}

/**
 * Dựng 7 ngày chuỗi đăng nhập: `day` ngày đã nhận; ô hôm nay là ô kế tiếp trừ khi đã nhận
 * rồi.
 */
export function buildStreak(
  day: number,
  claimedToday: boolean,
  rewards: readonly number[],
): readonly IStreakDay[] {
  return rewards.map((reward, index) => ({
    index,
    reward,
    isFinal: index === rewards.length - 1,
    state:
      index < day
        ? ('done' as const)
        : index === day && !claimedToday
        ? ('today' as const)
        : ('locked' as const),
  }));
}

/** Ngày lịch theo giờ máy (YYYY-MM-DD), dùng làm ref tiến độ của nhiệm vụ tính khi bấm. */
export function localDayKey(now: Date): string {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
