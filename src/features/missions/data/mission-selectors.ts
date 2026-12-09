import { MISSION_ACTION_ICONS } from './mission-content';
import type {
  MissionDefinition,
  MissionProgress,
  MissionRowModel,
  MissionStatus,
  RemoteMission,
  StreakDay,
} from '../types/mission.types';

/** Vietnamese thousands grouping (`12.500`) without relying on `Intl`. */
export function formatCoins(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** `HH:MM:SS` countdown label. */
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

export function buildMissionRows(
  definitions: readonly MissionDefinition[],
  progress: Readonly<Record<string, MissionProgress>>,
): readonly MissionRowModel[] {
  return definitions.map(definition => {
    const state = progress[definition.id] ?? {
      progress: 0,
      status: 'todo' as const,
      busy: false,
    };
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

/** Splits a server mission into its definition and the fan's progress. */
export function fromRemoteMission(mission: RemoteMission): {
  definition: MissionDefinition;
  progress: MissionProgress;
} {
  const status: MissionStatus =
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
 * Seven streak days: `day` days already claimed; today's slot is the next one unless it is
 * claimed already.
 */
export function buildStreak(
  day: number,
  claimedToday: boolean,
  rewards: readonly number[],
): readonly StreakDay[] {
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

/** Local calendar day (YYYY-MM-DD), used as the progress ref of missions counted on press. */
export function localDayKey(now: Date): string {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
