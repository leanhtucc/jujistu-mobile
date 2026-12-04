/**
 * Fixture proof for the missions and shop features.
 * Flow: __mocks__/data/{missions,shop} -> real selectors, MissionRow,
 * MissionStreakCard, ShopDropCard, MissionScreen and ShopScreen.
 * The two content modules are mocked with live getters so the real hooks and screens
 * run on fixture content; every other module is real.
 * Not here: the default-content flows already covered by MissionScreen.test.tsx and
 * ShopScreen.test.tsx.
 */
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MissionScreen } from '@jujistu/features/missions';
import { ShopScreen } from '@jujistu/features/shop';

import { MissionRow } from '../src/features/missions/components/MissionRow';
import { MissionStreakCard } from '../src/features/missions/components/MissionStreakCard';
import * as missionContent from '../src/features/missions/data/mission-content';
import {
  advanceMission,
  buildMissionRows,
  formatCoins,
  formatCountdown,
} from '../src/features/missions/data/mission-selectors';
import * as shopContent from '../src/features/shop/data/shop-content';
import {
  addToCart,
  buildCartLines,
  changeLineQuantity,
  chunk,
  computeTotals,
  countItems,
  defaultSize,
  filterProducts,
  formatVnd,
} from '../src/features/shop/data/shop-selectors';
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
import {
  CART_AT_LIMIT,
  CART_EMPTY,
  CART_EXPECTED_TOTALS,
  CART_FREE_SHIPPING_EXACT,
  CART_JUST_BELOW_FREE_SHIPPING,
  CART_MANY,
  CART_ONE_ITEM,
  CART_ORPHAN_LINE,
  CART_OVER_LIMIT,
  DROP_ENDED,
  DROP_LIVE,
  DROP_UPCOMING,
  FIXTURE_MAX_LINE_QUANTITY,
  PRODUCT_DISCOUNTED,
  PRODUCT_EXPENSIVE,
  PRODUCT_FREE,
  PRODUCT_LONG_NAME,
  PRODUCT_MINIMAL,
  PRODUCT_SOLD_OUT,
  PRODUCT_TICKET,
  SHOP_CATALOGUE,
  SHOP_EMPTY_CATALOGUE,
  SHOP_SINGLE_CATALOGUE,
  toCartLineModels,
} from './__mocks__/data/shop';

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

jest.mock('../src/features/shop/data/shop-content', () => {
  const actual = jest.requireActual<Record<string, unknown>>(
    '../src/features/shop/data/shop-content',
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
const shopState = (
  shopContent as unknown as { __state: Record<string, unknown> }
).__state;
const realMissionContent = jest.requireActual<Record<string, unknown>>(
  '../src/features/missions/data/mission-content',
);
const realShopContent = jest.requireActual<Record<string, unknown>>(
  '../src/features/shop/data/shop-content',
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

function pressLabel(tree: Tree, accessibilityLabel: string) {
  act(() => {
    tree.root.findAllByProps({ accessibilityLabel })[0].props.onPress();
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

function pressText(tree: Tree, prefix: string) {
  const text = tree.root.findAll(
    node =>
      typeof node.props.children === 'string' &&
      node.props.children.startsWith(prefix),
  )[0];
  let node: ReactTestRenderer.ReactTestInstance | null = text ?? null;
  while (node && typeof node.props.onPress !== 'function') {
    node = node.parent;
  }
  expect(node).not.toBeNull();
  act(() => {
    node?.props.onPress();
  });
}

function badge(tree: Tree) {
  const nodes = tree.root.findAllByProps({ testID: 'shop-cart-badge' });
  return nodes.length > 0 ? nodes[0].findByType(Text).props.children : null;
}

beforeEach(() => {
  jest.useFakeTimers();
  Object.assign(missionState, realMissionContent);
  Object.assign(shopState, realShopContent);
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

describe('shop fixtures with the real selectors', () => {
  const lines = (cart: Parameters<typeof toCartLineModels>[0]) =>
    toCartLineModels(cart, SHOP_CATALOGUE);

  it('computes totals around the free-shipping threshold', () => {
    expect(computeTotals(lines(CART_EMPTY))).toEqual(
      CART_EXPECTED_TOTALS.empty,
    );
    expect(computeTotals(lines(CART_ONE_ITEM))).toEqual(
      CART_EXPECTED_TOTALS.oneItem,
    );
    expect(computeTotals(lines(CART_MANY))).toEqual(CART_EXPECTED_TOTALS.many);
    expect(computeTotals(lines(CART_AT_LIMIT))).toEqual(
      CART_EXPECTED_TOTALS.atLimit,
    );
    expect(computeTotals(lines(CART_FREE_SHIPPING_EXACT))).toEqual(
      CART_EXPECTED_TOTALS.freeShippingExact,
    );
    expect(computeTotals(lines(CART_JUST_BELOW_FREE_SHIPPING))).toEqual(
      CART_EXPECTED_TOTALS.justBelow,
    );
  });

  it('charges the current price, never the struck-through old price', () => {
    const [line] = lines(CART_ONE_ITEM);
    expect(PRODUCT_DISCOUNTED.oldPrice).toBeGreaterThan(
      PRODUCT_DISCOUNTED.price,
    );
    expect(line.lineTotal).toBe(PRODUCT_DISCOUNTED.price);
  });

  it('formats edge prices', () => {
    expect(formatVnd(PRODUCT_FREE.price)).toBe('0₫');
    expect(formatVnd(PRODUCT_EXPENSIVE.price)).toBe('12.345.678₫');
  });

  it('clamps quantities at the line limit when merging and stepping', () => {
    const [atLimit] = CART_AT_LIMIT;
    expect(atLimit.quantity).toBe(FIXTURE_MAX_LINE_QUANTITY);
    expect(addToCart(CART_AT_LIMIT, { ...atLimit, quantity: 1 })).toEqual(
      CART_AT_LIMIT,
    );
    expect(changeLineQuantity(CART_AT_LIMIT, 0, 1)).toEqual(CART_AT_LIMIT);
    expect(changeLineQuantity(CART_AT_LIMIT, 0, -1)[0].quantity).toBe(
      FIXTURE_MAX_LINE_QUANTITY - 1,
    );
    // A stale line above the limit is pulled back by the next step.
    expect(changeLineQuantity(CART_OVER_LIMIT, 0, 1)[0].quantity).toBe(
      FIXTURE_MAX_LINE_QUANTITY,
    );
    expect(changeLineQuantity(CART_ONE_ITEM, 0, -1)).toEqual([]);
    expect(changeLineQuantity(CART_EMPTY, 0, 1)).toEqual([]);
  });

  it('keeps same-product lines in different sizes apart when merging', () => {
    shopState.PRODUCTS = SHOP_CATALOGUE;
    const merged = addToCart(CART_MANY, {
      productId: PRODUCT_DISCOUNTED.id,
      size: 'A1',
      quantity: 1,
    });
    expect(merged).toHaveLength(CART_MANY.length + 1);
    expect(countItems(merged)).toBe(countItems(CART_MANY) + 1);
    expect(countItems(CART_EMPTY)).toBe(0);
  });

  it('picks the default size and chunks the grid', () => {
    expect(defaultSize(PRODUCT_DISCOUNTED)).toBe('A2');
    expect(defaultSize(PRODUCT_MINIMAL)).toBe('Một cỡ');
    expect(chunk(SHOP_CATALOGUE, 2).map(row => row.length)).toEqual([
      2, 2, 2, 2, 1,
    ]);
    expect(chunk(SHOP_EMPTY_CATALOGUE, 2)).toEqual([]);
  });

  it('filters the fixture catalogue by category and search', () => {
    shopState.PRODUCTS = SHOP_CATALOGUE;
    expect(filterProducts('Gi', '').map(p => p.id)).toEqual([
      PRODUCT_DISCOUNTED.id,
      PRODUCT_EXPENSIVE.id,
    ]);
    expect(filterProducts('Vé', '').map(p => p.id)).toEqual([
      PRODUCT_TICKET.id,
    ]);
    expect(filterProducts('Tất cả', 'sold out').map(p => p.id)).toEqual([
      PRODUCT_SOLD_OUT.id,
    ]);
    expect(filterProducts('Tất cả', 'EXTREMELY LONG')).toHaveLength(1);
    expect(filterProducts('Tất cả', '')).toHaveLength(SHOP_CATALOGUE.length);

    shopState.PRODUCTS = SHOP_EMPTY_CATALOGUE;
    expect(filterProducts('Tất cả', '')).toEqual([]);
  });

  it('drops cart lines whose product is no longer in the catalogue', () => {
    shopState.PRODUCTS = SHOP_CATALOGUE;
    expect(buildCartLines(CART_ORPHAN_LINE).map(l => l.productId)).toEqual([
      PRODUCT_MINIMAL.id,
    ]);
  });
});

describe('ShopScreen on fixture content', () => {
  function useShopFixtures(
    products: typeof SHOP_CATALOGUE,
    cart: typeof CART_EMPTY = CART_EMPTY,
    dropId = 'none',
  ) {
    Object.assign(shopState, {
      PRODUCTS: products,
      INITIAL_CART: cart,
      DROP_PRODUCT_ID: dropId,
    });
  }

  function openCart(tree: Tree, count: number) {
    pressLabel(tree, `Giỏ hàng, ${count} món`);
  }

  it('renders every product variant, tag and long name', () => {
    useShopFixtures(SHOP_CATALOGUE);
    const tree = render(<ShopScreen />);
    SHOP_CATALOGUE.forEach(product =>
      expect(has(tree, `shop-product-${product.id}`)).toBe(true),
    );
    expect(hasText(tree, PRODUCT_LONG_NAME.name)).toBe(true);
    expect(hasText(tree, 'Hết hàng')).toBe(true);
    expect(hasText(tree, formatVnd(PRODUCT_DISCOUNTED.oldPrice ?? 0))).toBe(
      true,
    );
    expect(hasText(tree, '0₫')).toBe(true);
    expect(has(tree, 'shop-drop')).toBe(false);
    expect(badge(tree)).toBeNull();
  });

  it('shows the empty state, no drop and no badge for an empty catalogue', () => {
    useShopFixtures(SHOP_EMPTY_CATALOGUE);
    const tree = render(<ShopScreen />);
    expect(has(tree, 'shop-empty')).toBe(true);
    expect(has(tree, 'shop-drop')).toBe(false);
    expect(badge(tree)).toBeNull();
  });

  it('renders a single product in an odd grid row', () => {
    useShopFixtures(SHOP_SINGLE_CATALOGUE);
    const tree = render(<ShopScreen />);
    expect(testIds(tree, 'shop-product-fx-')).toContain(
      `shop-product-${PRODUCT_DISCOUNTED.id}`,
    );
    expect(has(tree, 'shop-empty')).toBe(false);
  });

  it('renders the drop card for each drop phase and opens its product', () => {
    [DROP_UPCOMING, DROP_LIVE, DROP_ENDED].forEach(drop => {
      useShopFixtures([...SHOP_CATALOGUE, drop], CART_EMPTY, drop.id);
      const tree = render(<ShopScreen />);
      expect(has(tree, 'shop-drop')).toBe(true);
      const card = tree.root.findAllByProps({ testID: 'shop-drop' })[0];
      expect(card.props.accessibilityLabel).toContain(formatVnd(drop.price));
      // The strike-through price only appears when the drop has an old price.
      expect(
        card.findAllByProps({ children: formatVnd(2_000_000) }).length > 0,
      ).toBe(drop.oldPrice !== undefined);

      press(tree, 'shop-drop');
      expect(has(tree, 'shop-product-sheet')).toBe(true);
    });
  });

  it('opens the ticket flow for a fixture ticket', () => {
    useShopFixtures(SHOP_CATALOGUE);
    const onOpenTicket = jest.fn();
    const tree = render(<ShopScreen onOpenTicket={onOpenTicket} />);
    press(tree, 'shop-category-Vé');
    press(tree, `shop-product-open-${PRODUCT_TICKET.id}`);
    expect(onOpenTicket).toHaveBeenCalledWith('a');
    expect(
      tree.root.findAllByProps({ testID: 'shop-product-sheet' })[0].props
        .visible,
    ).toBe(false);
  });

  it('adds a product from the sheet and caps the quantity at the line limit', () => {
    useShopFixtures(SHOP_CATALOGUE);
    const tree = render(<ShopScreen />);
    press(tree, `shop-product-open-${PRODUCT_DISCOUNTED.id}`);
    for (let step = 0; step < FIXTURE_MAX_LINE_QUANTITY + 3; step += 1) {
      pressLabel(tree, 'Tăng số lượng');
    }
    pressText(tree, 'Thêm vào giỏ');
    expect(badge(tree)).toBe(FIXTURE_MAX_LINE_QUANTITY);
    expect(has(tree, 'shop-toast')).toBe(true);
  });

  it('quick-adds a single-size sold-out-free accessory straight to the cart', () => {
    useShopFixtures(SHOP_CATALOGUE);
    const tree = render(<ShopScreen />);
    pressLabel(tree, `Thêm ${PRODUCT_MINIMAL.name} vào giỏ`);
    expect(badge(tree)).toBe(1);
  });

  it('opens an empty cart and shows the empty message', () => {
    useShopFixtures(SHOP_CATALOGUE, CART_EMPTY);
    const tree = render(<ShopScreen />);
    openCart(tree, 0);
    expect(has(tree, 'shop-cart-empty')).toBe(true);
    expect(has(tree, 'shop-cart-total')).toBe(false);
  });

  it('adds to the cart and checks out to the totals the fixtures predict', () => {
    useShopFixtures(SHOP_CATALOGUE, CART_ONE_ITEM);
    const tree = render(<ShopScreen />);
    expect(badge(tree)).toBe(1);
    openCart(tree, 1);
    expect(
      tree.root.findAllByProps({ testID: 'shop-cart-total' })[0].props.children,
    ).toBe(formatVnd(CART_EXPECTED_TOTALS.oneItem.total));
    expect(hasText(tree, 'Miễn phí')).toBe(true);

    pressText(tree, 'Thanh toán');
    expect(hasText(tree, 'Đang xử lý…')).toBe(true);
    act(() => {
      jest.advanceTimersByTime(1400);
    });
    expect(has(tree, 'shop-order-done')).toBe(true);

    pressText(tree, 'Tiếp tục mua sắm');
    expect(badge(tree)).toBeNull();
  });

  it('shows many lines with a free-shipping total', () => {
    useShopFixtures(SHOP_CATALOGUE, CART_MANY);
    const tree = render(<ShopScreen />);
    expect(badge(tree)).toBe(countItems(CART_MANY));
    openCart(tree, countItems(CART_MANY));
    expect(
      tree.root.findAllByProps({ testID: 'shop-cart-total' })[0].props.children,
    ).toBe(formatVnd(CART_EXPECTED_TOTALS.many.total));
    expect(hasText(tree, PRODUCT_DISCOUNTED.name)).toBe(true);
  });

  it('charges shipping one dong below the threshold and none at it', () => {
    useShopFixtures(SHOP_CATALOGUE, CART_JUST_BELOW_FREE_SHIPPING);
    const below = render(<ShopScreen />);
    openCart(below, 1);
    expect(hasText(below, formatVnd(30_000))).toBe(true);
    expect(
      below.root.findAllByProps({ testID: 'shop-cart-total' })[0].props
        .children,
    ).toBe(formatVnd(CART_EXPECTED_TOTALS.justBelow.total));

    useShopFixtures(SHOP_CATALOGUE, CART_FREE_SHIPPING_EXACT);
    const exact = render(<ShopScreen />);
    openCart(exact, countItems(CART_FREE_SHIPPING_EXACT));
    expect(hasText(exact, 'Miễn phí')).toBe(true);
    expect(
      exact.root.findAllByProps({ testID: 'shop-cart-total' })[0].props
        .children,
    ).toBe(formatVnd(CART_EXPECTED_TOTALS.freeShippingExact.total));
  });

  it('pulls an over-limit line back to the limit on the next increment', () => {
    useShopFixtures(SHOP_CATALOGUE, CART_OVER_LIMIT);
    const tree = render(<ShopScreen />);
    expect(badge(tree)).toBe(FIXTURE_MAX_LINE_QUANTITY + 3);
    openCart(tree, FIXTURE_MAX_LINE_QUANTITY + 3);
    pressLabel(tree, `Tăng số lượng ${PRODUCT_MINIMAL.name}`);
    expect(badge(tree)).toBe(FIXTURE_MAX_LINE_QUANTITY);
  });

  it('keeps a line at the limit when incrementing and lowers it by one', () => {
    useShopFixtures(SHOP_CATALOGUE, CART_AT_LIMIT);
    const tree = render(<ShopScreen />);
    openCart(tree, FIXTURE_MAX_LINE_QUANTITY);
    pressLabel(tree, `Tăng số lượng ${PRODUCT_MINIMAL.name}`);
    expect(badge(tree)).toBe(FIXTURE_MAX_LINE_QUANTITY);
    pressLabel(tree, `Giảm số lượng ${PRODUCT_MINIMAL.name}`);
    expect(badge(tree)).toBe(FIXTURE_MAX_LINE_QUANTITY - 1);
  });
});
