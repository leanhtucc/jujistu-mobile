/**
 * Fixture proof for the missions feature.
 * Flow: __mocks__/data/missions -> real selectors, MissionRow and MissionStreakCard.
 * Not here: MissionScreen against the mission service, covered by MissionScreen.test.tsx.
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MissionRow } from '../src/features/missions/components/MissionRow';
import { MissionStreakCard } from '../src/features/missions/components/MissionStreakCard';
import {
  buildMissionRows,
  formatCoins,
  formatCountdown,
} from '../src/features/missions/data/mission-selectors';
import {
  MISSION_ALL_STATUSES,
  MISSION_DAILY_DEFINITIONS,
  MISSION_EMPTY_DEFINITIONS,
  MISSION_PROGRESS_ALL_CLAIMED,
  MISSION_PROGRESS_MIXED,
  MISSION_PROGRESS_NONE,
  MISSION_REFRESH_SECONDS,
  MISSION_STATE_PROGRESS,
  MISSION_WALLET_COINS,
  MISSION_WEEKLY_DEFINITIONS,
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
} from './__mocks__/data/missions';
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

type TTree = ReactTestRenderer.ReactTestRenderer;

const mounted: TTree[] = [];

function render(element: React.ReactElement): TTree {
  let tree!: TTree;
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}

function has(tree: TTree, testID: string) {
  return tree.root.findAllByProps({ testID }).length > 0;
}

function hasText(tree: TTree, text: string) {
  return tree.root.findAllByProps({ children: text }).length > 0;
}

/** Text split over several children, e.g. `+{reward} Xu`. */
function hasJoinedText(tree: TTree, text: string) {
  return (
    tree.root.findAll(
      node =>
        Array.isArray(node.props.children) &&
        node.props.children.join('') === text,
    ).length > 0
  );
}

/** Distinct testIDs that start with `prefix`. */
function testIds(tree: TTree, prefix: string) {
  const ids = tree.root
    .findAll(
      node =>
        typeof node.props.testID === 'string' &&
        node.props.testID.startsWith(prefix),
    )
    .map(node => node.props.testID as string);
  return Array.from(new Set(ids));
}

function press(tree: TTree, testID: string) {
  act(() => {
    tree.root.findAllByProps({ testID })[0].props.onPress();
  });
}

beforeEach(() => {
  jest.useFakeTimers();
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
