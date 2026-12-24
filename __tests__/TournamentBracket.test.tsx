import { TournamentDetailScreen } from '@jujistu/features/tournaments';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { TOURNAMENTS } from '../src/features/tournaments/data/tournament-content';
import { tournamentKeys } from '../src/features/tournaments/hooks/use-tournaments';
import {
  parseBracket,
  parseBracketCategories,
} from '../src/features/tournaments/services/bracket-service';

const side = (name: string, state = '') => ({
  name,
  club: `Đoàn ${name}`,
  known: true,
  state,
});
const tbd = (name: string) => ({
  name,
  club: 'Chờ kết quả',
  known: false,
  state: 'tbd',
});
const match = (id: number, status: string, red: unknown, blue: unknown) => ({
  id,
  bout: status === 'BYE' ? null : id,
  status,
  red,
  blue,
  // Server luôn trả 0 - 0, kể cả trận đã xong
  score_red: 0,
  score_blue: 0,
  result_text: status === 'FINISHED' ? 'KO' : '—',
});

const LIVE_BRACKET = {
  type: 'KO',
  rounds: [
    {
      label: 'Bán kết',
      matches: [
        match(1, 'FINISHED', side('An', 'lose'), side('Bình', 'win')),
        match(2, 'BYE', side('Cường', 'win'), tbd('Miễn đấu (BYE)')),
      ],
    },
    {
      label: 'Chung kết',
      matches: [match(3, 'FIGHTING', side('Bình'), side('Cường'))],
    },
  ],
};
const WAITING_BRACKET = {
  type: 'KO',
  rounds: [
    {
      label: 'Chung kết',
      matches: [match(9, 'SCHEDULED', side('Dũng'), tbd('Thắng trận #8'))],
    },
  ],
};

const CATEGORIES = [
  { id: 5, name: 'Nháp', bracket: 'draft' },
  { id: 6, name: 'Fighting Nam 62kg', bracket: 'published' },
  { id: 7, name: 'Fighting Nữ 52kg', bracket: 'published' },
  { id: 8, name: 'Chưa bốc thăm', bracket: 'none' },
];

describe('bracket parsing', () => {
  it('keeps only the categories with a published bracket', () => {
    expect(parseBracketCategories(CATEGORIES).map(c => c.id)).toEqual([6, 7]);
  });

  it('reads the winner, the bye and the way a match was won', () => {
    const [semi, final] = parseBracket(LIVE_BRACKET)!.rounds;
    expect(semi.matches[0]).toMatchObject({
      status: 'finished',
      resultText: 'KO',
      red: { isWinner: false },
      blue: { isWinner: true },
    });
    expect(semi.matches[1]).toMatchObject({ status: 'bye', bout: null });
    expect(final.matches[0]).toMatchObject({ status: 'live', resultText: '' });
  });

  it('returns null for an unpublished bracket and rejects a malformed one', () => {
    expect(parseBracket(null)).toBeNull();
    expect(() => parseBracket({ rounds: null })).toThrow('Malformed bracket');
  });
});

describe('bracket tab', () => {
  const originalFetch = globalThis.fetch;
  let client: QueryClient;
  let tree: ReactTestRenderer.ReactTestRenderer;
  let brackets: Record<string, unknown>;
  const onPressMatch = jest.fn();

  const respond = (body: unknown, status = 200) => ({
    ok: status < 400,
    status,
    headers: { get: () => (body === null ? '' : 'application/json') },
    json: async () => body,
    text: async () => '',
  });
  const count = (testID: string) => tree.root.findAllByProps({ testID }).length;
  // Chờ đúng thứ cần thấy, không đếm nhịp: lịch và kết quả cũng tải lại lúc mở màn nên số nhịp thay đổi
  const waitUntil = async (isReady: () => boolean) => {
    for (let tries = 0; tries < 200 && !isReady(); tries += 1) {
      await act(() => new Promise<void>(r => setTimeout(r, 5)));
    }
  };
  const waitFor = (testID: string) => waitUntil(() => count(testID) > 0);
  const press = (testID: string) =>
    act(() => tree.root.findAllByProps({ testID })[0].props.onPress());
  const texts = () => JSON.stringify(tree.toJSON());

  async function open(categories: unknown = CATEGORIES) {
    globalThis.fetch = jest.fn(async (url: string) => {
      if (url.endsWith('/public/events/41/categories')) {
        return respond(categories);
      }
      const id = /categories\/(\d+)\/bracket$/.exec(url)?.[1] ?? '';
      return id in brackets ? respond(brackets[id]) : respond({}, 500);
    }) as unknown as typeof fetch;
    client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    client.setQueryData(tournamentKeys.list, [
      { ...TOURNAMENTS[0], id: '41', status: 'live', hasFullDetail: false },
    ]);
    client.setQueryData(['tournaments', 'schedule', '41'], {
      days: [],
      entriesByDay: [],
    });
    client.setQueryData(['tournaments', 'results', '41'], {
      results: [],
      medalTable: [],
    });
    act(() => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <QueryClientProvider client={client}>
            <TournamentDetailScreen
              initialTab="Nhánh đấu"
              onBack={jest.fn()}
              onPressMatch={onPressMatch}
              tournamentId="41"
            />
          </QueryClientProvider>
        </SafeAreaProvider>,
      );
    });
    await waitUntil(
      () =>
        client.getQueryState(['tournaments', 'bracket-categories', '41'])
          ?.status === 'success',
    );
  }

  beforeEach(() => {
    onPressMatch.mockClear();
    brackets = { 6: LIVE_BRACKET, 7: WAITING_BRACKET };
  });
  afterEach(() => {
    act(() => tree.unmount());
    client.clear();
    globalThis.fetch = originalFetch;
  });

  it('shows the rounds, lists byes in one line and opens only the live match', async () => {
    await open();
    await waitFor('bracket-round-Bán kết');
    expect(count('bracket-round-Bán kết')).toBeGreaterThan(0);
    expect(count('bracket-match-2')).toBe(0);
    expect(
      tree.root
        .findAllByProps({ testID: 'bracket-byes-Bán kết' })[0]
        .props.children.join(''),
    ).toContain('Cường');
    expect(count('bracket-byes-Chung kết')).toBe(0);
    expect(texts()).toContain('THẮNG');

    const card = (id: number) =>
      tree.root.findAllByProps({ testID: `bracket-match-${id}` })[0].props;
    expect(card(1).disabled).toBe(true);
    press('bracket-match-3');
    expect(onPressMatch).toHaveBeenCalledWith(3);
  });

  it('switches to another category', async () => {
    await open();
    await waitFor('bracket-change-category');
    press('bracket-change-category');
    press('bracket-category-7');
    await waitFor('bracket-match-9');
    expect(count('bracket-match-9')).toBeGreaterThan(0);
    expect(count('bracket-match-1')).toBe(0);
    expect(texts()).toContain('Thắng trận #8');
  });

  it('says so when the bracket was taken down', async () => {
    brackets[6] = null;
    await open();
    await waitFor('bracket-empty');
    expect(count('bracket-empty')).toBeGreaterThan(0);
  });

  it('retries after a failed request', async () => {
    delete brackets[6];
    await open();
    await waitFor('bracket-error');
    expect(count('bracket-error')).toBeGreaterThan(0);
    brackets[6] = LIVE_BRACKET;
    act(() =>
      tree.root.findAllByProps({ label: 'Thử lại' })[0].props.onPress(),
    );
    await waitFor('bracket-match-1');
    expect(count('bracket-match-1')).toBeGreaterThan(0);
  });

  it('hides the tab when no bracket is published', async () => {
    await open([CATEGORIES[0], CATEGORIES[3]]);
    await waitFor('tournament-info');
    expect(count('tournament-tab-Nhánh đấu')).toBe(0);
    expect(count('tournament-info')).toBeGreaterThan(0);
  });
});
