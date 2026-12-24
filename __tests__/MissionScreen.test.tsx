/**
 * Missions screen against a mocked mission service.
 * Flow: MissionScreen -> useMissions / useWallet -> mission-service (mocked here).
 */
import { MissionScreen } from '@jujistu/features/missions';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  buildStreak,
  formatCoins,
  formatCountdown,
  fromRemoteMission,
} from '../src/features/missions/data/mission-selectors';
import * as missionService from '../src/features/missions/services/mission-service';
import type { IRemoteMission } from '../src/features/missions/types/mission.types';

jest.mock('../src/features/missions/services/mission-service', () => ({
  listMissionsApi: jest.fn(),
  reportProgressApi: jest.fn(),
  claimMissionApi: jest.fn(),
  getWalletApi: jest.fn(),
  getStreakApi: jest.fn(),
  claimStreakApi: jest.fn(),
}));

const service = missionService as jest.Mocked<typeof missionService>;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const mission = (over: Partial<IRemoteMission>): IRemoteMission => ({
  code: 'DAILY_LOGIN',
  title: 'Đăng nhập hôm nay',
  reward: 10,
  target: 1,
  action: 'LOGIN',
  systemTracked: true,
  progress: 1,
  status: 'CLAIMABLE',
  ...over,
});
const DAILY = [
  mission({}),
  mission({
    code: 'WATCH_VIDEO_3',
    title: 'Xem 3 video',
    reward: 20,
    target: 3,
    action: 'WATCH_VIDEO',
    systemTracked: false,
    progress: 1,
    status: 'IN_PROGRESS',
  }),
  mission({
    code: 'READ_RULES',
    title: 'Đọc luật thi đấu',
    action: 'READ_RULES',
    systemTracked: false,
    progress: 0,
    status: 'IN_PROGRESS',
  }),
];
const WEEKLY = [
  mission({
    code: 'LOGIN_5_DAYS',
    title: 'Đăng nhập 5 ngày',
    reward: 100,
    target: 5,
    progress: 2,
    status: 'IN_PROGRESS',
  }),
];
// Resets 3 seconds after the fake clock's start.
const RESETS_AT = new Date(Date.parse('2026-12-09T10:00:03Z')).toISOString();

let tree: ReactTestRenderer.ReactTestRenderer;

async function render(element: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await Promise.resolve();
  });
}

const has = (testID: string) => tree.root.findAllByProps({ testID }).length > 0;
const coinLabel = () =>
  tree.root.findByProps({ testID: 'mission-coins' }).props.accessibilityLabel;

async function pressRow(code: string) {
  const row = tree.root.findByProps({ testID: `mission-row-${code}` });
  await act(async () => {
    row.findAllByProps({ accessibilityRole: 'button' })[0].props.onPress();
  });
  await act(async () => {
    await Promise.resolve();
  });
}

beforeAll(() => {
  notifyManager.setScheduler(callback => callback());
});

beforeEach(() => {
  jest.useFakeTimers({ now: Date.parse('2026-12-09T10:00:00Z') });
  service.listMissionsApi.mockImplementation(async period => ({
    resetsAt: RESETS_AT,
    done: period === 'DAILY' ? 0 : 1,
    total: period === 'DAILY' ? 3 : 4,
    items: period === 'DAILY' ? DAILY : WEEKLY,
  }));
  service.getWalletApi.mockResolvedValue({ balance: 12500 });
  service.getStreakApi.mockResolvedValue({
    day: 4,
    claimedToday: false,
    rewards: [10, 10, 20, 20, 30, 30, 100],
  });
  service.claimMissionApi.mockResolvedValue(10);
  service.claimStreakApi.mockResolvedValue(30);
  service.reportProgressApi.mockResolvedValue();
});

afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('mission selectors', () => {
  it('formats coins and the reset countdown', () => {
    expect(formatCoins(12500)).toBe('12.500');
    expect(formatCoins(1234567)).toBe('1.234.567');
    expect(formatCountdown(16071)).toBe('04:27:51');
    expect(formatCountdown(-5)).toBe('00:00:00');
  });

  it('maps server statuses to row states', () => {
    expect(fromRemoteMission(DAILY[0]).progress.status).toBe('claimable');
    expect(fromRemoteMission(DAILY[1]).progress.status).toBe('todo');
    expect(fromRemoteMission(WEEKLY[0]).progress.status).toBe('pending');
    expect(
      fromRemoteMission(mission({ status: 'CLAIMED' })).progress.status,
    ).toBe('claimed');
  });

  it('marks today after the claimed days and locks the rest', () => {
    const rewards = [10, 10, 20, 20, 30, 30, 100];
    expect(buildStreak(4, false, rewards).map(day => day.state)).toEqual([
      'done',
      'done',
      'done',
      'done',
      'today',
      'locked',
      'locked',
    ]);
    expect(buildStreak(5, true, rewards)[4].state).toBe('done');
    expect(buildStreak(5, true, rewards)[5].state).toBe('locked');
    expect(buildStreak(0, false, rewards)[6].isFinal).toBe(true);
  });
});

describe('MissionScreen', () => {
  it('asks a signed-out fan to sign in and requests nothing', async () => {
    const onLogin = jest.fn();
    await render(<MissionScreen onLogin={onLogin} signedIn={false} />);
    expect(has('sign-in-gate')).toBe(true);
    expect(service.listMissionsApi).not.toHaveBeenCalled();
  });

  it('renders the server balance, streak, week and daily missions', async () => {
    await render(<MissionScreen />);
    expect(coinLabel()).toBe('Số dư 12.500 Xu');
    expect(has('mission-streak-claim')).toBe(true);
    ['DAILY_LOGIN', 'WATCH_VIDEO_3', 'READ_RULES'].forEach(code =>
      expect(has(`mission-row-${code}`)).toBe(true),
    );
    expect(
      tree.root.findAllByProps({ children: '1 / 4' }).length +
        tree.root.findAll(
          node =>
            Array.isArray(node.props.children) &&
            node.props.children.join('') === '1 / 4',
        ).length,
    ).toBeGreaterThan(0);
  });

  it('claims a finished mission and refetches the wallet', async () => {
    await render(<MissionScreen />);
    service.getWalletApi.mockResolvedValue({ balance: 12510 });
    await pressRow('DAILY_LOGIN');
    expect(service.claimMissionApi).toHaveBeenCalledWith('DAILY_LOGIN');
    expect(has('mission-toast')).toBe(true);
    expect(coinLabel()).toBe('Số dư 12.510 Xu');
  });

  it('opens the gift screen from the coin balance', async () => {
    const onOpenRewards = jest.fn();
    await render(<MissionScreen onOpenRewards={onOpenRewards} />);
    act(() => {
      tree.root.findByProps({ testID: 'mission-coins' }).props.onPress();
    });
    expect(onOpenRewards).toHaveBeenCalledTimes(1);
  });

  it('opens the content screen for a mission that has one', async () => {
    const onOpenAction = jest.fn();
    await render(<MissionScreen onOpenAction={onOpenAction} />);
    await pressRow('WATCH_VIDEO_3');
    expect(onOpenAction).toHaveBeenCalledWith('WATCH_VIDEO');
    expect(service.reportProgressApi).not.toHaveBeenCalled();
  });

  it('counts a step on press when the mission has no screen', async () => {
    await render(<MissionScreen onOpenAction={jest.fn()} />);
    await pressRow('READ_RULES');
    expect(service.reportProgressApi).toHaveBeenCalledWith(
      'READ_RULES',
      expect.stringMatching(/^app:\d{4}-\d{2}-\d{2}$/),
    );
  });

  it('claims the login streak', async () => {
    await render(<MissionScreen />);
    await act(async () => {
      tree.root.findByProps({ testID: 'mission-streak-claim' }).props.onPress();
    });
    expect(service.claimStreakApi).toHaveBeenCalledTimes(1);
  });

  it('shows server-tracked weekly missions without an action button', async () => {
    await render(<MissionScreen />);
    await act(async () => {
      tree.root.findByProps({ testID: 'mission-tabs-week' }).props.onPress();
    });
    const row = tree.root.findByProps({ testID: 'mission-row-LOGIN_5_DAYS' });
    expect(row.findAllByProps({ accessibilityRole: 'button' })).toHaveLength(0);
    expect(has('mission-row-DAILY_LOGIN')).toBe(false);
  });

  it('counts down to the reset time from the server', async () => {
    await render(<MissionScreen />);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(
      tree.root.findAllByProps({ children: '00:00:02' }).length,
    ).toBeGreaterThan(0);
  });

  it('offers a retry when the missions fail to load', async () => {
    service.listMissionsApi.mockRejectedValue(new Error('offline'));
    await render(<MissionScreen />);
    expect(has('mission-error')).toBe(true);
  });
});
