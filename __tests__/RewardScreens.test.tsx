/**
 * Màn Đổi quà và Lịch sử đổi quà với API được mock ở apiRequest.
 * Luồng: màn hình -> use-rewards -> reward-service (thật) -> apiRequest (mock).
 */
import { RedemptionsScreen, RewardsScreen } from '@jujistu/features/missions';
import { apiRequest } from '@jujistu/shared/services/api';
import { AppButton } from '@jujistu/ui';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import {
  buildRewardRows,
  formatExpiry,
} from '../src/features/missions/data/reward-selectors';

jest.mock('@jujistu/shared/services/api', () => ({
  ...jest.requireActual('@jujistu/shared/services/api'),
  apiRequest: jest.fn(),
}));

const request = apiRequest as jest.Mock;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const NOW = Date.parse('2026-12-25T05:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

const wireReward = (over: Record<string, unknown> = {}) => ({
  id: 1,
  name: 'Băng quấn tay',
  image_url: 'https://example.com/1.jpg',
  price: 50,
  stock: 20,
  expires_at: new Date(NOW + 5.5 * DAY).toISOString(),
  ...over,
});
const wireRedemption = (over: Record<string, unknown> = {}) => ({
  code: 'GQ-ABCD2345',
  reward_id: 1,
  reward_name: 'Băng quấn tay',
  image_url: 'https://example.com/1.jpg',
  price: 50,
  created_at: '2026-12-25T05:00:00.000Z',
  delivered_at: null,
  ...over,
});

let tree: ReactTestRenderer.ReactTestRenderer;
let server: {
  rewards: unknown[];
  redemptions: unknown[];
  balance: number;
  redeem: () => Promise<unknown>;
};

const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i += 1) {
      await Promise.resolve();
    }
  });

// staleTime như app thật: dữ liệu còn mới thì mở lại màn không tải lại
const newClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 5 * 60 * 1000 },
      mutations: { retry: false },
    },
  });

async function render(element: React.ReactElement, client = newClient()) {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={client}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  await flush();
}

const has = (testID: string) => tree.root.findAllByProps({ testID }).length > 0;
const screenText = () =>
  tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''))
    .join('\n');
const button = (label: string) =>
  tree.root
    .findAllByType(AppButton)
    .filter(
      node => (node.props.accessibilityLabel ?? node.props.label) === label,
    );
const redeemCalls = () =>
  request.mock.calls.filter(([, options]) => options.method === 'POST');

async function press(label: string) {
  await act(async () => {
    button(label)[0].props.onPress();
  });
  await flush();
}

beforeAll(() => {
  notifyManager.setScheduler(callback => callback());
});

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  server = {
    rewards: [
      wireReward(),
      wireReward({ id: 2, name: 'Đai võ lưu niệm', price: 300 }),
    ],
    redemptions: [],
    balance: 120,
    redeem: async () => {
      server.balance = 70;
      server.redemptions = [wireRedemption()];
      return { redemption: wireRedemption(), balance: 70 };
    },
  };
  request.mockImplementation(async (path: string) => {
    switch (path) {
      case '/api/identity/public/rewards':
        return server.rewards;
      case '/api/identity/me/redemptions':
        return server.redemptions;
      case '/api/identity/me/wallet':
        return { balance: server.balance, recent: [] };
      case '/api/identity/me/rewards/1/redeem':
        return server.redeem();
      default:
        throw new Error(`Unexpected path ${path}`);
    }
  });
});

afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('reward selectors', () => {
  it('rounds the remaining days down and names the last day', () => {
    const at = (ms: number) => new Date(NOW + ms).toISOString();
    expect(formatExpiry(at(5.9 * DAY), NOW)).toBe('Hết hạn sau 5 ngày');
    expect(formatExpiry(at(DAY / 2), NOW)).toBe('Còn dưới 1 ngày');
    expect(formatExpiry(at(0), NOW)).toBe('Đã hết hạn');
  });

  it('explains why a gift cannot be redeemed', () => {
    const base = {
      id: 1,
      name: 'Quà',
      imageUrl: 'x',
      price: 100,
      stock: 1,
      expiresAt: new Date(NOW + DAY).toISOString(),
    };
    const rows = buildRewardRows(
      [
        base,
        { ...base, id: 2, stock: 0 },
        { ...base, id: 3, expiresAt: new Date(NOW).toISOString() },
        { ...base, id: 4, price: 180 },
        { ...base, id: 5 },
      ],
      [
        {
          code: 'GQ-A',
          rewardId: 5,
          rewardName: 'Quà',
          imageUrl: 'x',
          price: 100,
          createdAt: '',
          deliveredAt: null,
        },
      ],
      100,
      NOW,
    );
    expect(rows.map(row => row.status)).toEqual([
      'available',
      'soldOut',
      'expired',
      'notEnoughCoins',
      'redeemed',
    ]);
    expect(rows[3].missingCoins).toBe(80);
  });
});

describe('RewardsScreen', () => {
  const open = (onOpenHistory = jest.fn()) =>
    render(
      <RewardsScreen
        onBack={jest.fn()}
        onOpenHistory={onOpenHistory}
        userId="us_a"
      />,
    );

  it('shows stock, expiry and the missing coins', async () => {
    await open();
    expect(screenText()).toContain('Còn 20 · Hết hạn sau 5 ngày');
    expect(screenText()).toContain('Thiếu 180 Xu');
    expect(button('Đổi Băng quấn tay').length).toBeGreaterThan(0);
    expect(button('Đổi Đai võ lưu niệm')).toHaveLength(0);
  });

  it('asks before spending coins, then opens the history', async () => {
    const onOpenHistory = jest.fn();
    await open(onOpenHistory);
    await press('Đổi Băng quấn tay');
    expect(redeemCalls()).toHaveLength(0);
    expect(screenText()).toContain('Dùng 50 Xu, số dư còn 70 Xu');

    await press('Đổi quà');
    expect(redeemCalls()).toHaveLength(1);
    expect(onOpenHistory).toHaveBeenCalledTimes(1);
    expect(
      tree.root.findByProps({ testID: 'rewards-balance' }).props
        .accessibilityLabel,
    ).toBe('Số dư của bạn 70 Xu');
    expect(screenText()).toContain('Đã đổi');
  });

  it('spends nothing when the fan cancels', async () => {
    await open();
    await press('Đổi Băng quấn tay');
    await press('Hủy');
    expect(redeemCalls()).toHaveLength(0);
  });

  it('explains a rejected redemption and stays on the screen', async () => {
    const onOpenHistory = jest.fn();
    server.redeem = async () => {
      throw new Error('REWARD_OUT_OF_STOCK');
    };
    await open(onOpenHistory);
    await press('Đổi Băng quấn tay');
    await press('Đổi quà');
    expect(has('rewards-toast')).toBe(true);
    expect(screenText()).toContain('Món này vừa hết');
    expect(onOpenHistory).not.toHaveBeenCalled();
  });

  it('never offers a gift when the history fails to load', async () => {
    const answer = request.getMockImplementation();
    request.mockImplementation(async (path: string) => {
      if (path === '/api/identity/me/redemptions') {
        throw new Error('offline');
      }
      return answer?.(path);
    });
    await open();
    expect(has('rewards-error')).toBe(true);
    expect(button('Đổi Băng quấn tay')).toHaveLength(0);
  });
});

describe('RedemptionsScreen', () => {
  it('shows the code, its status and how to claim the gift', async () => {
    server.redemptions = [
      wireRedemption(),
      wireRedemption({
        code: 'GQ-ZZZZ9999',
        delivered_at: '2026-12-26T05:00:00.000Z',
      }),
    ];
    await render(<RedemptionsScreen onBack={jest.fn()} userId="us_a" />);
    expect(screenText()).toContain('GQ-ABCD2345');
    expect(screenText()).toContain('Chờ nhận quà');
    expect(screenText()).toContain('Đã nhận quà 26/12/2026');
    expect(has('redemptions-guide')).toBe(true);
    expect(screenText()).toContain('vijj@ptit.com');
  });

  it('never shows the codes of the previous account on the same device', async () => {
    const client = newClient();
    server.redemptions = [wireRedemption()];
    await render(
      <RedemptionsScreen onBack={jest.fn()} userId="us_a" />,
      client,
    );
    expect(screenText()).toContain('GQ-ABCD2345');
    act(() => tree.unmount());

    server.redemptions = [];
    await render(
      <RedemptionsScreen onBack={jest.fn()} userId="us_b" />,
      client,
    );
    expect(screenText()).not.toContain('GQ-ABCD2345');
    expect(has('redemptions-empty')).toBe(true);
  });

  it('shows an empty state without the claim guide', async () => {
    await render(<RedemptionsScreen onBack={jest.fn()} userId="us_a" />);
    expect(has('redemptions-empty')).toBe(true);
    expect(has('redemptions-guide')).toBe(false);
  });
});
