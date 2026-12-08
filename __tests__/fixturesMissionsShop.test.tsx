/**
 * Fixture proof for the missions feature.
 * Flow: __mocks__/data/missions -> real selectors, MissionRow, MissionStreakCard
 * and MissionScreen.
 * The content module is mocked with live getters so the real hooks and screens
 * run on fixture content; every other module is real.
 * Not here: the default-content flows already covered by MissionScreen.test.tsx.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MissionScreen } from '@jujistu/features/missions';

import { MissionRow } from '../src/features/missions/components/MissionRow';
import { MissionStreakCard } from '../src/features/missions/components/MissionStreakCard';
import * as missionContent from '../src/features/missions/data/mission-content';
import {
  advanceMission,
  buildMissionRows,
  formatCoins,
  formatCountdown,
} from '../src/features/missions/data/mission-selectors';
import {
  MISSION_ALL_STATUSES,
  MISSION_DAILY_DEFINITIONS,
  MISSION_DEF_MULTI_STEP,
  MISSION_DEF_SYSTEM_RECORDED,
  MISSION_EMPTY_DEFINITIONS,
  MISSION_PROGRESS_ALL_CLAIMED,
  MISSION_PROGRESS_MIXED,
  MISSION_PROGRESS_NONE,
  MISSION_REFRESH_SECONDS,
  MISSION_STATE_PROGRESS,
  MISSION_WALLET_COINS,
  MISSION_WEEKLY_DEFINITIONS,
  STREAK_CLAIM_REWARD_FIXTURE,
  STREAK_DAYS_BROKEN,
  STREAK_DAYS_MAX,
  STREAK_DAYS_MID,
  STREAK_DAYS_ZERO,
  STREAK_LABELS,
  STREAK_REWARDS_EDGE,
  STREAK_REWARDS_NORMAL,
  MISSION_DEF_MAX_REWARD,
  MISSION_DEF_SINGLE_STEP,
  MISSION_DEF_ZERO_REWARD,
  MISSION_DEF_WEEKLY_MULTI,
} from './__mocks__/data/missions';
// The factories copy every real export and expose it through a getter over `state`,
// so a test changes content by assigning to `state` before rendering.
jest.mock('../src/features/missions/data/mission-content', () => {
  const actual = jest.requireActual<Record<string, unknown>>(
    '../src/features/missions/data/mission-content',
  );
  const state: Record<string, unknown> = { ...actual };
  const mocked: Record<string, unknown> = { __esModule: true, __state: state };
  Object.keys(actual).forEach(key =>
    Object.defineProperty(mocked, key, {
      enumerable: true,
      get: () => state[key],
    }),
  );
  return mocked;
});

const missionState = (
  missionContent as unknown as { __state: Record<string, unknown> }
).__state;
const realMissionContent = jest.requireActual<Record<string, unknown>>(
  '../src/features/missions/data/mission-content',
);

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

type Tree = ReactTestRenderer.ReactTestRenderer;

const mounted: Tree[] = [];

function render(element: React.ReactElement): Tree {
  let tree!: Tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}

function has(tree: Tree, testID: string) {
  return tree.root.findAllByProps({ testID }).length > 0;
}

function hasText(tree: Tree, text: string) {
  return tree.root.findAllByProps({ children: text }).length > 0;
}

/** Text split over several children, e.g. `+{reward} Xu`. */
function hasJoinedText(tree: Tree, text: string) {
  return (
    tree.root.findAll(
      node =>
        Array.isArray(node.props.children) &&
        node.props.children.join('') === text,
    ).length > 0
  );
}

/** Distinct testIDs that start with `prefix`. */
function testIds(tree: Tree, prefix: string) {
  const ids = tree.root
    .findAll(
      node =>
        typeof node.props.testID === 'string' &&
        node.props.testID.startsWith(prefix),
    )
    .map(node => node.props.testID as string);
  return Array.from(new Set(ids));
}

function press(tree: Tree, testID: string) {
  act(() => {
    tree.root.findAllByProps({ testID })[0].props.onPress();
  });
}

function coinLabel(tree: Tree) {
  return tree.root.findAllByProps({ testID: 'mission-coins' })[0].props
    .accessibilityLabel;
}

function pressMissionButton(tree: Tree, missionId: string) {
  const row = tree.root.findAllByProps({
    testID: `mission-row-${missionId}`,
  })[0];
  const button = row.findAllByProps({ accessibilityRole: 'button' })[0];
  expect(button).toBeDefined();
  act(() => {
    button.props.onPress();
  });
}

function rowButtons(tree: Tree, missionId: string) {
  return tree.root
    .findAllByProps({ testID: `mission-row-${missionId}` })[0]
    .findAllByProps({ accessibilityRole: 'button' });
}

beforeEach(() => {
  jest.useFakeTimers();
  Object.assign(missionState, realMissionContent);
});

afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  jest.useRealTimers();
});

describe('missions fixtures with the real selectors', () => {
  it('builds a row for every state with the right progress flags', () => {
    const rows = buildMissionRows(
      MISSION_DAILY_DEFINITIONS,
      MISSION_PROGRESS_MIXED,
    );
    expect(rows.map(row => row.status)).toEqual([
      'claimable',
      'todo',
      'pending',
      'claimable',
      'todo',
      'claimed',
    ]);
    expect(rows.map(row => row.showProgress)).toEqual([
      false,
      true,
      false,
      false,
      true,
      false,
    ]);
    expect(rows[4].busy).toBe(true);
    // System-recorded missions have target 0: no division by zero.
    expect(rows[2]).toMatchObject({ fraction: 0, progressLabel: '0/0' });
    expect(rows[1]).toMatchObject({ fraction: 1 / 3, progressLabel: '1/3' });
  });

  it('handles an empty list, missing progress and an all-claimed list', () => {
    expect(
      buildMissionRows(MISSION_EMPTY_DEFINITIONS, MISSION_PROGRESS_MIXED),
    ).toEqual([]);

    const fresh = buildMissionRows(
      MISSION_WEEKLY_DEFINITIONS,
      MISSION_PROGRESS_NONE,
    );
    expect(
      fresh.every(row => row.status === 'todo' && row.progress === 0),
    ).toBe(true);

    const all = buildMissionRows(
      [...MISSION_DAILY_DEFINITIONS, ...MISSION_WEEKLY_DEFINITIONS],
      MISSION_PROGRESS_ALL_CLAIMED,
    );
    expect(all.every(row => row.status === 'claimed')).toBe(true);
    expect(
      all.filter(row => row.target > 0).every(row => row.fraction === 1),
    ).toBe(true);
  });

  it('exposes every mission status through the state fixtures', () => {
    const statuses = Object.values(MISSION_STATE_PROGRESS).map(
      state => state.status,
    );
    expect(new Set(statuses)).toEqual(new Set(MISSION_ALL_STATUSES));
  });

  it('advances a multi-step mission to claimable and never past the target', () => {
    const start = MISSION_STATE_PROGRESS.available;
    const first = advanceMission(MISSION_DEF_MULTI_STEP, start);
    expect(first).toEqual({ progress: 1, status: 'todo', busy: false });
    const last = advanceMission(MISSION_DEF_MULTI_STEP, {
      ...first,
      progress: MISSION_DEF_MULTI_STEP.target,
    });
    expect(last).toEqual({
      progress: MISSION_DEF_MULTI_STEP.target,
      status: 'claimable',
      busy: false,
    });
    // A system-recorded mission (target 0) completes in one step.
    expect(advanceMission(MISSION_DEF_SYSTEM_RECORDED, start).status).toBe(
      'claimable',
    );
  });

  it('formats edge rewards, balances and countdowns', () => {
    expect(formatCoins(MISSION_DEF_ZERO_REWARD.reward)).toBe('0');
    expect(formatCoins(MISSION_DEF_MAX_REWARD.reward)).toBe('1.000.000');
    expect(formatCoins(MISSION_WALLET_COINS.large)).toBe('1.234.567');
    expect(formatCountdown(MISSION_REFRESH_SECONDS.expired)).toBe('00:00:00');
    expect(formatCountdown(MISSION_REFRESH_SECONDS.lastSecond)).toBe(
      '00:00:01',
    );
    expect(formatCountdown(MISSION_REFRESH_SECONDS.almostDay)).toBe('23:59:59');
  });
});

describe('missions fixtures in the real components', () => {
  it('renders each streak variant and reports the claim', () => {
    const variants = [
      {
        days: STREAK_DAYS_ZERO,
        label: STREAK_LABELS.zero,
        done: 0,
        claim: true,
      },
      { days: STREAK_DAYS_MID, label: STREAK_LABELS.mid, done: 3, claim: true },
      {
        days: STREAK_DAYS_MAX,
        label: STREAK_LABELS.max,
        done: 7,
        claim: false,
      },
      {
        days: STREAK_DAYS_BROKEN,
        label: STREAK_LABELS.broken,
        done: 2,
        claim: true,
      },
    ];

    variants.forEach(({ days, label, done, claim }) => {
      const onClaim = jest.fn();
      const tree = render(
        <MissionStreakCard days={days} label={label} onClaim={onClaim} />,
      );
      expect(testIds(tree, 'mission-streak-done-')).toHaveLength(done);
      expect(has(tree, 'mission-streak-claim')).toBe(claim);
      expect(hasText(tree, label)).toBe(true);
      if (claim) {
        press(tree, 'mission-streak-claim');
        expect(onClaim).toHaveBeenCalledTimes(1);
      }
    });
  });

  it('labels the claim day with its reward and marks a missed day as closed', () => {
    const tree = render(
      <MissionStreakCard
        days={STREAK_DAYS_BROKEN}
        label={STREAK_LABELS.broken}
        onClaim={jest.fn()}
      />,
    );
    const reward = STREAK_REWARDS_EDGE[3];
    expect(
      tree.root.findAllByProps({
        accessibilityLabel: `Nhận thưởng đăng nhập ngày 4, ${reward} Xu`,
      }).length,
    ).toBeGreaterThan(0);
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Ngày 3 chưa mở' }).length,
    ).toBeGreaterThan(0);
    expect(STREAK_REWARDS_NORMAL).toHaveLength(STREAK_DAYS_MID.length);
  });

  it('renders a row per mission state with the matching action', () => {
    const rows = buildMissionRows(
      MISSION_DAILY_DEFINITIONS,
      MISSION_PROGRESS_MIXED,
    );
    const onPress = jest.fn();
    const trees = rows.map(row =>
      render(<MissionRow mission={row} onPress={onPress} />),
    );

    // claimable, todo, pending (system), claimable (zero reward), busy, claimed.
    expect(hasText(trees[0], 'Nhận')).toBe(true);
    expect(hasText(trees[1], 'Thực hiện')).toBe(true);
    expect(has(trees[1], 'mission-progress-fx-daily-multi')).toBe(true);
    expect(hasText(trees[2], 'Tự ghi nhận')).toBe(true);
    expect(
      trees[2].root.findAllByProps({ accessibilityRole: 'button' }),
    ).toHaveLength(0);
    expect(hasJoinedText(trees[3], '+0 Xu')).toBe(true);
    expect(hasText(trees[4], 'Đang mở…')).toBe(true);
    expect(hasJoinedText(trees[4], '+1.000.000 Xu')).toBe(true);
    expect(has(trees[5], 'mission-claimed-fx-daily-long')).toBe(true);

    act(() => {
      trees[0].root
        .findAllByProps({ accessibilityRole: 'button' })[0]
        .props.onPress();
    });
    expect(onPress).toHaveBeenCalledWith(MISSION_DEF_SINGLE_STEP.id);
  });
});

describe('MissionScreen on fixture content', () => {
  function useMissionFixtures(overrides: Record<string, unknown> = {}): void {
    Object.assign(missionState, {
      MISSIONS_BY_TAB: {
        today: MISSION_DAILY_DEFINITIONS,
        week: MISSION_WEEKLY_DEFINITIONS,
      },
      INITIAL_MISSION_PROGRESS: MISSION_PROGRESS_MIXED,
      STREAK_CLAIM_REWARD: STREAK_CLAIM_REWARD_FIXTURE,
      ...overrides,
    });
  }

  it('reports a claimed reward through onEarn and keeps the app-owned balance', () => {
    useMissionFixtures();
    const onEarn = jest.fn();
    const tree = render(
      <MissionScreen coins={MISSION_WALLET_COINS.empty} onEarn={onEarn} />,
    );
    expect(coinLabel(tree)).toBe('Số dư 0 Xu');

    pressMissionButton(tree, MISSION_DEF_SINGLE_STEP.id);
    expect(onEarn).toHaveBeenCalledWith(MISSION_DEF_SINGLE_STEP.reward);
    // The wallet is owned by the app shell, so the label follows the prop only.
    expect(coinLabel(tree)).toBe('Số dư 0 Xu');
    expect(has(tree, 'mission-claimed-fx-daily-single')).toBe(true);
    expect(has(tree, 'mission-toast')).toBe(true);
  });

  it('pays zero and very large rewards without breaking the balance label', () => {
    useMissionFixtures({
      INITIAL_MISSION_PROGRESS: {
        ...MISSION_PROGRESS_MIXED,
        [MISSION_DEF_MAX_REWARD.id]: MISSION_STATE_PROGRESS.completed,
      },
    });
    const onEarn = jest.fn();
    const tree = render(
      <MissionScreen coins={MISSION_WALLET_COINS.large} onEarn={onEarn} />,
    );
    expect(coinLabel(tree)).toBe('Số dư 1.234.567 Xu');

    pressMissionButton(tree, MISSION_DEF_ZERO_REWARD.id);
    pressMissionButton(tree, MISSION_DEF_MAX_REWARD.id);
    expect(onEarn.mock.calls).toEqual([
      [MISSION_DEF_ZERO_REWARD.reward],
      [MISSION_DEF_MAX_REWARD.reward],
    ]);
  });

  it('keeps a local balance when the app passes no wallet', () => {
    useMissionFixtures({ INITIAL_COINS: MISSION_WALLET_COINS.empty });
    const tree = render(<MissionScreen />);
    expect(coinLabel(tree)).toBe('Số dư 0 Xu');
    pressMissionButton(tree, MISSION_DEF_SINGLE_STEP.id);
    expect(coinLabel(tree)).toBe('Số dư 50 Xu');
  });

  it('shows claimed, system-recorded and busy rows without a usable action', () => {
    useMissionFixtures();
    const tree = render(<MissionScreen />);
    expect(rowButtons(tree, 'fx-daily-long')).toHaveLength(0);
    expect(rowButtons(tree, 'fx-daily-system')).toHaveLength(0);
    expect(hasText(tree, 'Đang mở…')).toBe(true);
  });

  it('renders no mission rows for an empty list but keeps streak and week', () => {
    useMissionFixtures({
      MISSIONS_BY_TAB: {
        today: MISSION_EMPTY_DEFINITIONS,
        week: MISSION_EMPTY_DEFINITIONS,
      },
      INITIAL_MISSION_PROGRESS: MISSION_PROGRESS_NONE,
    });
    const tree = render(<MissionScreen />);
    expect(testIds(tree, 'mission-row-')).toHaveLength(0);
    expect(has(tree, 'mission-streak')).toBe(true);
    expect(has(tree, 'mission-week')).toBe(true);
  });

  it('offers nothing to press when every mission is claimed', () => {
    useMissionFixtures({
      INITIAL_MISSION_PROGRESS: MISSION_PROGRESS_ALL_CLAIMED,
    });
    const tree = render(<MissionScreen />);
    MISSION_DAILY_DEFINITIONS.forEach(definition =>
      expect(rowButtons(tree, definition.id)).toHaveLength(0),
    );
    expect(testIds(tree, 'mission-claimed-')).toHaveLength(
      MISSION_DAILY_DEFINITIONS.length,
    );

    press(tree, 'mission-tabs-week');
    MISSION_WEEKLY_DEFINITIONS.forEach(definition =>
      expect(rowButtons(tree, definition.id)).toHaveLength(0),
    );
  });

  it('advances a weekly multi-step mission and reports the step', () => {
    useMissionFixtures();
    const tree = render(<MissionScreen />);
    press(tree, 'mission-tabs-week');
    expect(hasText(tree, '0/7')).toBe(true);

    pressMissionButton(tree, MISSION_DEF_WEEKLY_MULTI.id);
    act(() => {
      jest.advanceTimersByTime(1200);
    });
    expect(hasText(tree, '1/7')).toBe(true);
    expect(hasText(tree, 'Tiến độ 1/7')).toBe(true);
  });

  it('caps the weekly total when claims exceed it', () => {
    useMissionFixtures({
      INITIAL_MISSION_PROGRESS: MISSION_PROGRESS_ALL_CLAIMED,
      WEEK_MISSION_TOTAL: 5,
      WEEK_BASE_DONE: 4,
    });
    const tree = render(<MissionScreen />);
    expect(
      tree.root.findAllByProps({
        accessibilityLabel: 'Đã hoàn thành 5 trên 5 nhiệm vụ tuần',
      }).length,
    ).toBeGreaterThan(0);
  });

  it('claims the streak from day one and pays the configured reward', () => {
    useMissionFixtures({ STREAK_BASE_DONE: 0 });
    const onEarn = jest.fn();
    const tree = render(<MissionScreen coins={0} onEarn={onEarn} />);
    expect(testIds(tree, 'mission-streak-done-')).toHaveLength(0);
    expect(hasText(tree, '0 / 7 ngày')).toBe(true);

    press(tree, 'mission-streak-claim');
    expect(onEarn).toHaveBeenCalledWith(STREAK_CLAIM_REWARD_FIXTURE);
    expect(has(tree, 'mission-streak-done-0')).toBe(true);
    expect(has(tree, 'mission-streak-claim')).toBe(false);
  });

  it('has no claim button once the streak is at its maximum', () => {
    useMissionFixtures({ STREAK_BASE_DONE: 7 });
    const tree = render(<MissionScreen />);
    expect(testIds(tree, 'mission-streak-done-')).toHaveLength(7);
    expect(has(tree, 'mission-streak-claim')).toBe(false);
    expect(hasText(tree, '7 / 7 ngày')).toBe(true);
  });

  it('stops the refresh countdown at zero', () => {
    useMissionFixtures({
      INITIAL_REFRESH_SECONDS: MISSION_REFRESH_SECONDS.lastSecond,
    });
    const tree = render(<MissionScreen />);
    expect(hasText(tree, '00:00:01')).toBe(true);
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(hasText(tree, '00:00:00')).toBe(true);
  });
});
