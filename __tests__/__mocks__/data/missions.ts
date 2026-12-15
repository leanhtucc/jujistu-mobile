/**
 * Missions test fixtures.
 * Flow: tests -> these fixtures -> real mission selectors, hook, MissionRow,
 * MissionStreakCard and MissionScreen (see `fixturesMissionsShop.test.tsx`).
 * Covers every mission state, daily and weekly lists, streak variants, reward edge
 * values and wallet balances. All data is fake and deterministic.
 * Not here: assertions (the test owns those) and anything under `src/`.
 */
import type {
  IMissionDefinition,
  IMissionProgress,
  TMissionStatus,
  IStreakDay,
  TStreakDayState,
} from '@jujistu/features/missions/types/mission.types';

/** One-step daily mission with a normal reward. */
export const MISSION_DEF_SINGLE_STEP: IMissionDefinition = {
  id: 'fx-daily-single',
  icon: 'calendarCheck',
  title: 'Fixture single step',
  reward: 50,
  target: 1,
};

/** Multi-step daily mission, so a progress bar is shown. */
export const MISSION_DEF_MULTI_STEP: IMissionDefinition = {
  id: 'fx-daily-multi',
  icon: 'playCirclePhosphor',
  title: 'Fixture three steps',
  reward: 120,
  target: 3,
};

/** System-recorded mission: `target` 0 means no player action. */
export const MISSION_DEF_SYSTEM_RECORDED: IMissionDefinition = {
  id: 'fx-daily-system',
  icon: 'youtubeLogo',
  title: 'Fixture system recorded',
  reward: 100,
  target: 0,
};

/** Edge: a mission that pays nothing. */
export const MISSION_DEF_ZERO_REWARD: IMissionDefinition = {
  id: 'fx-daily-zero',
  icon: 'medal',
  title: 'Fixture zero reward',
  reward: 0,
  target: 1,
};

/** Edge: a reward large enough to need two thousands separators. */
export const MISSION_DEF_MAX_REWARD: IMissionDefinition = {
  id: 'fx-daily-max',
  icon: 'target',
  title: 'Fixture max reward',
  reward: 1_000_000,
  target: 2,
};

/** Edge: a title long enough to wrap several lines. */
export const MISSION_DEF_LONG_TITLE: IMissionDefinition = {
  id: 'fx-daily-long',
  icon: 'medal',
  title:
    'Fixture mission with a very long title that must wrap over several lines without breaking the row layout or hiding the reward',
  reward: 10,
  target: 1,
};

/** Weekly mission with a high target. */
export const MISSION_DEF_WEEKLY_MULTI: IMissionDefinition = {
  id: 'fx-week-multi',
  icon: 'path',
  title: 'Fixture weekly seven steps',
  reward: 300,
  target: 7,
};

/** Weekly one-step mission. */
export const MISSION_DEF_WEEKLY_SINGLE: IMissionDefinition = {
  id: 'fx-week-single',
  icon: 'storefront',
  title: 'Fixture weekly single',
  reward: 200,
  target: 1,
};

/** Daily list covering every kind of definition. */
export const MISSION_DAILY_DEFINITIONS: readonly IMissionDefinition[] = [
  MISSION_DEF_SINGLE_STEP,
  MISSION_DEF_MULTI_STEP,
  MISSION_DEF_SYSTEM_RECORDED,
  MISSION_DEF_ZERO_REWARD,
  MISSION_DEF_MAX_REWARD,
  MISSION_DEF_LONG_TITLE,
];

/** Weekly list. */
export const MISSION_WEEKLY_DEFINITIONS: readonly IMissionDefinition[] = [
  MISSION_DEF_WEEKLY_MULTI,
  MISSION_DEF_WEEKLY_SINGLE,
];

/** Edge: no missions at all (empty tab). */
export const MISSION_EMPTY_DEFINITIONS: readonly IMissionDefinition[] = [];

/**
 * One progress value per mission state.
 * `locked` is the system-recorded `pending` state (no button); `available` is a
 * `todo` mission not started yet.
 */
export const MISSION_STATE_PROGRESS = {
  locked: { progress: 0, status: 'pending', busy: false },
  available: { progress: 0, status: 'todo', busy: false },
  inProgress: { progress: 1, status: 'todo', busy: false },
  busy: { progress: 1, status: 'todo', busy: true },
  completed: { progress: 1, status: 'claimable', busy: false },
  claimed: { progress: 1, status: 'claimed', busy: false },
} as const satisfies Record<string, IMissionProgress>;

/** Every status the type allows, for exhaustive checks. */
export const MISSION_ALL_STATUSES: readonly TMissionStatus[] = [
  'todo',
  'claimable',
  'claimed',
  'pending',
];

/** Progress map that puts the daily and weekly definitions in different states. */
export const MISSION_PROGRESS_MIXED: Record<string, IMissionProgress> = {
  [MISSION_DEF_SINGLE_STEP.id]: {
    progress: 1,
    status: 'claimable',
    busy: false,
  },
  [MISSION_DEF_MULTI_STEP.id]: { progress: 1, status: 'todo', busy: false },
  [MISSION_DEF_SYSTEM_RECORDED.id]: MISSION_STATE_PROGRESS.locked,
  [MISSION_DEF_ZERO_REWARD.id]: {
    progress: 1,
    status: 'claimable',
    busy: false,
  },
  [MISSION_DEF_MAX_REWARD.id]: { progress: 1, status: 'todo', busy: true },
  [MISSION_DEF_LONG_TITLE.id]: MISSION_STATE_PROGRESS.claimed,
  [MISSION_DEF_WEEKLY_MULTI.id]: MISSION_STATE_PROGRESS.available,
  [MISSION_DEF_WEEKLY_SINGLE.id]: MISSION_STATE_PROGRESS.claimed,
};

/** Every mission claimed: nothing is left to do. */
export const MISSION_PROGRESS_ALL_CLAIMED: Record<string, IMissionProgress> =
  Object.fromEntries(
    [...MISSION_DAILY_DEFINITIONS, ...MISSION_WEEKLY_DEFINITIONS].map(
      definition => [
        definition.id,
        {
          progress: definition.target,
          status: 'claimed',
          busy: false,
        } satisfies IMissionProgress,
      ],
    ),
  );

/** Edge: progress with no entry for any mission (selectors fall back to `todo`). */
export const MISSION_PROGRESS_NONE: Record<string, IMissionProgress> = {};

/** Wallet balances: empty, typical and very large. */
export const MISSION_WALLET_COINS = {
  empty: 0,
  typical: 12_500,
  large: 1_234_567,
} as const;

/** Builds a seven-day streak from day states. */
function streak(
  states: readonly TStreakDayState[],
  rewards: readonly number[],
): readonly IStreakDay[] {
  return states.map((state, index) => ({
    index,
    reward: rewards[index],
    state,
    isFinal: index === states.length - 1,
  }));
}

/** Normal reward ladder for the seven streak days. */
export const STREAK_REWARDS_NORMAL: readonly number[] = [
  5, 5, 10, 10, 20, 20, 50,
];

/** Edge rewards: zero on the first day, a huge final prize. */
export const STREAK_REWARDS_EDGE: readonly number[] = [
  0, 1, 10, 10, 20, 50, 1_000_000,
];

/** Streak at 0: nothing done, today is the first day. */
export const STREAK_DAYS_ZERO: readonly IStreakDay[] = streak(
  ['today', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked'],
  STREAK_REWARDS_NORMAL,
);

/** Streak in the middle: three done, today is the fourth. */
export const STREAK_DAYS_MID: readonly IStreakDay[] = streak(
  ['done', 'done', 'done', 'today', 'locked', 'locked', 'locked'],
  STREAK_REWARDS_NORMAL,
);

/** Streak at max: all seven done, no claim button. */
export const STREAK_DAYS_MAX: readonly IStreakDay[] = streak(
  ['done', 'done', 'done', 'done', 'done', 'done', 'done'],
  STREAK_REWARDS_NORMAL,
);

/** Broken streak: a missed day (locked) sits between done days and today. */
export const STREAK_DAYS_BROKEN: readonly IStreakDay[] = streak(
  ['done', 'done', 'locked', 'today', 'locked', 'locked', 'locked'],
  STREAK_REWARDS_EDGE,
);

/** Streak card label for each fixture. */
export const STREAK_LABELS = {
  zero: '0 / 7 ngày',
  mid: '3 / 7 ngày',
  max: '7 / 7 ngày',
  broken: '2 / 7 ngày',
} as const;

/** Reward granted by the streak claim in the screen-level tests. */
export const STREAK_CLAIM_REWARD_FIXTURE = 25;

/** Seconds on the refresh countdown: zero, one second left, a full day minus one. */
export const MISSION_REFRESH_SECONDS = {
  expired: 0,
  lastSecond: 1,
  almostDay: 86_399,
} as const;
