import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { io } from 'socket.io-client';

import { TournamentScheduleTab } from '../src/features/tournaments/components/TournamentScheduleTab';
import { useMatchScore } from '../src/features/tournaments/hooks/use-match-score';
import { useTournamentSchedule } from '../src/features/tournaments/hooks/use-tournaments';
import { MatchScoreScreen } from '../src/features/tournaments/screens/MatchScoreScreen';
import {
  parseMatchScore,
  watchMatchScore,
} from '../src/features/tournaments/services/match-score-service';
import { parseSchedule } from '../src/features/tournaments/services/tournament-service';
import { ScreenActiveProvider } from '../src/shared/hooks/use-screen-active';
import { createQueryClient } from '../src/shared/services/api/query-client';

jest.mock('socket.io-client', () => ({ io: jest.fn() }));

type TAck = (error: Error | null, ack?: unknown) => void;

/** Socket giả: test tự phát sự kiện của server và tự trả lời từng lệnh `watch`. */
class FakeSocket {
  connected = false;
  id: string | undefined;
  readonly watches: { matchId: number; ack: TAck }[] = [];
  private handlers = new Map<string, (value?: unknown) => void>();

  on(event: string, handler: (value?: unknown) => void) {
    this.handlers.set(event, handler);
  }
  off() {
    this.handlers.clear();
  }
  timeout() {
    return {
      emit: (_event: string, body: { matchId: number }, ack: TAck) =>
        this.watches.push({ matchId: body.matchId, ack }),
    };
  }
  disconnect() {
    this.connected = false;
    this.id = undefined;
  }
  receive(event: string, value?: unknown) {
    this.handlers.get(event)?.(value);
  }
  connectAs(id: string) {
    this.connected = true;
    this.id = id;
    this.receive('connect');
  }
  drop() {
    this.disconnect();
    this.receive('disconnect');
  }
}

const line = { tech: 2, win: 10, pen: 0, fin: 0 };
const wire = (updatedAt: string) => ({
  matchId: 491,
  status: 'live',
  match: {
    bout: 2,
    category: 'Thử Nam',
    round: 'Tứ kết',
    red: { name: 'An', club: 'Hà Nội' },
    blue: { name: 'Bình', club: 'Huế' },
  },
  rounds: [
    {
      round: 1,
      judges: [{ judge: 'J1', approved: true, red: line, blue: line }],
    },
  ],
  result: null,
  updatedAt,
});

describe('parseMatchScore', () => {
  it('keeps a waiting match without names or rounds', () => {
    expect(
      parseMatchScore({
        matchId: 495,
        status: 'waiting',
        match: null,
        rounds: [],
        result: null,
        updatedAt: null,
      }),
    ).toEqual({
      matchId: 495,
      status: 'waiting',
      match: null,
      rounds: [],
      result: null,
      updatedAt: null,
    });
  });

  it('takes the winner from the result', () => {
    const score = parseMatchScore({
      ...wire('t1'),
      status: 'finished',
      result: { winCorner: 'BLUE', resultType: 'KO', finishRound: 1 },
    });
    expect(score.result).toEqual({
      winCorner: 'BLUE',
      resultType: 'KO',
      finishRound: 1,
    });
    expect(score.rounds[0].judges[0].red.win).toBe(10);
  });

  it('rejects an unknown status', () => {
    expect(() => parseMatchScore({ matchId: 1, status: '?' })).toThrow(
      'Malformed match score',
    );
  });
});

describe('watchMatchScore', () => {
  let socket: FakeSocket;
  const onScore = jest.fn();
  const onLiveChange = jest.fn();
  const onUnavailable = jest.fn();
  const start = () =>
    watchMatchScore(491, { onLiveChange, onScore, onUnavailable });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    socket = new FakeSocket();
    (io as jest.Mock).mockReturnValue(socket);
  });
  afterEach(() => jest.useRealTimers());

  it('asks for the score again on every reconnect', () => {
    start();
    socket.connectAs('a');
    socket.watches[0].ack(null, { ok: true, score: wire('t1') });
    socket.drop();
    socket.connectAs('b');
    socket.watches[1].ack(null, { ok: true, score: wire('t2') });

    expect(socket.watches.map(w => w.matchId)).toEqual([491, 491]);
    expect(onScore.mock.calls.map(([s]) => s.updatedAt)).toEqual(['t1', 't2']);
    expect(onLiveChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it('retries on the same connection while the server is unavailable', () => {
    start();
    socket.connectAs('a');
    socket.watches[0].ack(null, { ok: false, code: 'SCORE_UNAVAILABLE' });
    jest.advanceTimersByTime(3_000);
    socket.watches[1].ack(new Error('timeout'));
    jest.advanceTimersByTime(3_000);

    expect(socket.watches).toHaveLength(3);
    expect(onUnavailable).not.toHaveBeenCalled();
  });

  it('drops the pending retry when the connection is lost', () => {
    start();
    socket.connectAs('a');
    socket.watches[0].ack(null, { ok: false, code: 'SCORE_UNAVAILABLE' });
    socket.drop();
    socket.connectAs('b');
    jest.advanceTimersByTime(3_000);

    expect(socket.watches).toHaveLength(2);
  });

  it.each([
    [
      'the match is not public',
      () => socket.watches[0].ack(null, { ok: false, code: 'MATCH_NOT_FOUND' }),
    ],
    ['the event gets hidden', () => socket.receive('hidden', { matchId: 491 })],
  ])('stops for good when %s', (_name, happen) => {
    start();
    socket.connectAs('a');
    happen();
    jest.advanceTimersByTime(60_000);

    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(socket.connected).toBe(false);
    expect(socket.watches).toHaveLength(1);
  });

  it('ignores answers that arrive after leaving or for an old connection', () => {
    const stop = start();
    socket.connectAs('a');
    socket.drop();
    socket.connectAs('b');
    socket.watches[0].ack(new Error('timeout'));
    stop();
    socket.watches[1].ack(null, { ok: true, score: wire('t1') });
    jest.advanceTimersByTime(60_000);

    expect(onScore).not.toHaveBeenCalled();
    expect(socket.watches).toHaveLength(2);
  });

  const withRedLine = (red: unknown) => ({
    ...wire('t1'),
    rounds: [
      { round: 1, judges: [{ judge: 'J1', approved: true, red, blue: line }] },
    ],
  });

  it.each([
    ['an unknown status', { ...wire('t1'), status: '?' }],
    ['a non-numeric point', withRedLine({ ...line, win: '10' })],
    ['a missing corner', withRedLine(undefined)],
    ['missing rounds', { ...wire('t1'), rounds: undefined }],
    ['missing judges', { ...wire('t1'), rounds: [{ round: 1 }] }],
  ])('skips a push with %s and keeps receiving', (_name, malformed) => {
    start();
    socket.connectAs('a');
    socket.receive('score', malformed);
    expect(onScore).not.toHaveBeenCalled();

    socket.receive('score', wire('t2'));
    expect(onScore).toHaveBeenCalledTimes(1);
  });
});

describe('useMatchScore', () => {
  const originalFetch = globalThis.fetch;
  // Mỗi lần hook mở nối là một socket mới, theo đúng thứ tự
  let sockets: FakeSocket[];
  let answerHttp: (body: unknown) => void;
  let changeAppState: (state: AppStateStatus) => void;
  let result: ReturnType<typeof useMatchScore>;
  let tree: ReactTestRenderer.ReactTestRenderer;

  function Probe() {
    result = useMatchScore(491);
    return null;
  }
  const screen = (isActive: boolean) => (
    <ScreenActiveProvider value={isActive}>
      <Probe />
    </ScreenActiveProvider>
  );
  const show = (isActive: boolean) => act(() => tree.update(screen(isActive)));
  const serverAnswers = (socket: FakeSocket, updatedAt: string) =>
    act(() => {
      socket.connectAs(updatedAt);
      socket.watches[0].ack(null, { ok: true, score: wire(updatedAt) });
    });

  beforeEach(() => {
    sockets = [];
    (io as jest.Mock).mockImplementation(() => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    });
    globalThis.fetch = jest.fn(
      () =>
        new Promise(resolve => {
          answerHttp = body =>
            resolve({ ok: true, status: 200, json: async () => body });
        }),
    ) as unknown as typeof fetch;
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, handler) => {
        changeAppState = handler as typeof changeAppState;
        return { remove: jest.fn() } as never;
      });
    act(() => {
      tree = ReactTestRenderer.create(screen(true));
    });
  });
  afterEach(() => {
    act(() => tree.unmount());
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('shows the score from HTTP while the socket is not connected', async () => {
    await act(async () => answerHttp(wire('t1')));

    expect(result.score?.updatedAt).toBe('t1');
    expect(result.isLive).toBe(false);
  });

  it('keeps the newer score when an older one arrives late', async () => {
    serverAnswers(sockets[0], 't2');
    await act(async () => answerHttp(wire('t1')));
    expect(result.score?.updatedAt).toBe('t2');

    act(() => sockets[0].receive('score', wire('t3')));
    expect(result.score?.updatedAt).toBe('t3');
    expect(result.isLive).toBe(true);
  });

  it.each([
    ['another screen covers it', () => show(false), () => show(true)],
    [
      'the app goes to the background',
      () => act(() => changeAppState('background')),
      () => act(() => changeAppState('active')),
    ],
  ])('disconnects when %s and reconnects after', (_name, leave, comeBack) => {
    serverAnswers(sockets[0], 't1');
    leave();
    expect(sockets[0].connected).toBe(false);
    expect(sockets).toHaveLength(1);
    // Vẫn giữ điểm đang có trong lúc chờ nối lại
    expect(result).toMatchObject({ isLive: false, score: { updatedAt: 't1' } });

    comeBack();
    expect(sockets).toHaveLength(2);
    serverAnswers(sockets[1], 't2');
    expect(result).toMatchObject({ isLive: true, score: { updatedAt: 't2' } });
  });

  it('disconnects when the screen is closed', () => {
    serverAnswers(sockets[0], 't1');
    act(() => tree.unmount());
    expect(sockets[0].connected).toBe(false);
  });

  it('reports a hidden event and tries again when coming back', () => {
    serverAnswers(sockets[0], 't1');
    act(() => sockets[0].receive('hidden', { matchId: 491 }));
    expect(result.isUnavailable).toBe(true);

    show(false);
    show(true);
    serverAnswers(sockets[1], 't2');
    expect(result).toMatchObject({ isUnavailable: false, isLive: true });
  });
});

describe('useTournamentSchedule', () => {
  const originalFetch = globalThis.fetch;
  let fighting: number;
  let shown: number | undefined;
  let tree: ReactTestRenderer.ReactTestRenderer;

  // Lịch server trả tại thời điểm hỏi: chỉ trận `fighting` đang đấu
  const answer = () => ({
    days: [
      {
        date: '2026-12-25',
        slots: [
          {
            name: 'Sàn 1',
            matches: [491, 492].map(id => ({
              id,
              time: '08:10',
              status: id === fighting ? 'FIGHTING' : 'FINISHED',
            })),
          },
        ],
      },
    ],
  });
  function Probe() {
    shown = useTournamentSchedule('42', true)
      ?.entriesByDay.flat()
      .find(entry => entry.status === 'now')?.match?.id;
    return null;
  }
  const client = createQueryClient();
  const element = (active: boolean) => (
    <QueryClientProvider client={client}>
      <ScreenActiveProvider value={active}>
        <Probe />
      </ScreenActiveProvider>
    </QueryClientProvider>
  );
  const wait = (ms: number) =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });

  beforeEach(() => {
    jest.useFakeTimers();
    fighting = 491;
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => answer(),
    })) as unknown as typeof fetch;
  });
  afterEach(() => {
    act(() => tree.unmount());
    client.clear();
    globalThis.fetch = originalFetch;
    jest.useRealTimers();
  });

  it('moves to the next fighting match while the screen stays open', async () => {
    act(() => {
      tree = ReactTestRenderer.create(element(true));
    });
    await wait(100);
    expect(shown).toBe(491);

    fighting = 492;
    await wait(5_100);
    expect(shown).toBe(492);
  });

  it('stops asking while the screen is covered', async () => {
    act(() => {
      tree = ReactTestRenderer.create(element(true));
    });
    await wait(100);
    act(() => tree.update(element(false)));
    const calls = (globalThis.fetch as jest.Mock).mock.calls.length;
    await wait(30_000);
    expect(globalThis.fetch).toHaveBeenCalledTimes(calls);
  });
});

// Lịch có một trận đang đấu và một trận chưa đấu
const schedule = parseSchedule({
  days: [
    {
      date: '2026-12-25',
      slots: [
        {
          name: 'Sàn 1',
          matches: [
            {
              id: 491,
              time: '08:10',
              status: 'FIGHTING',
              round_label: 'Tứ kết',
              category_name: 'Thử Nam',
              red: { name: 'Lâm' },
              blue: { name: 'Tài' },
            },
            {
              id: 492,
              time: '08:20',
              status: 'SCHEDULED',
              round_label: 'Tứ kết',
              category_name: 'Thử Nam',
              red: { name: 'Dương' },
              blue: null,
            },
          ],
        },
      ],
    },
  ],
});

describe('TournamentScheduleTab', () => {
  it('opens the pressed match, also when it has not started', () => {
    const onPressMatch = jest.fn();
    const onPressWatch = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <TournamentScheduleTab
          activeDay={schedule.days[0]}
          days={schedule.days}
          onPressMatch={onPressMatch}
          onPressWatch={onPressWatch}
          onSelectDay={jest.fn()}
          sessions={schedule.entriesByDay[0]}
          todayIndex={0}
        />,
      );
    });
    const press = (props: object) =>
      act(() => tree.root.findAllByProps(props)[0].props.onPress());

    press({ testID: 'tournament-match-492' });
    press({ testID: 'tournament-match-491' });
    expect(onPressMatch.mock.calls).toEqual([[492], [491]]);

    // Nút YouTube của trận đang đấu vẫn là nút riêng
    press({ label: 'Xem trên YouTube' });
    expect(onPressWatch).toHaveBeenCalledTimes(1);
    expect(onPressMatch).toHaveBeenCalledTimes(2);
    act(() => tree.unmount());
  });
});

describe('MatchScoreScreen', () => {
  const originalFetch = globalThis.fetch;
  let socket: FakeSocket;
  let tree: ReactTestRenderer.ReactTestRenderer;

  /** Mọi chữ đang hiện trên màn, nối lại thành một chuỗi. */
  const textOf = (node: ReactTestRenderer.ReactTestRendererNode): string =>
    typeof node === 'string'
      ? node
      : (node.children ?? []).map(textOf).join(' ');
  const shownText = () =>
    [tree.toJSON() ?? []].flat().map(textOf).join(' ').replace(/\s+/g, ' ');
  const total = (corner: 'ĐỎ' | 'XANH') =>
    tree.root.findAllByProps({ testID: `match-score-total-${corner}` })[0].props
      .children;
  const push = (score: unknown) => act(() => socket.receive('score', score));

  const judge = (name: string, red: number, blue: number, approved = true) => ({
    judge: name,
    approved,
    red: { ...line, win: red },
    blue: { ...line, win: blue },
  });
  const waiting = {
    ...wire('t1'),
    status: 'waiting',
    match: null,
    rounds: [],
  };

  beforeEach(() => {
    socket = new FakeSocket();
    (io as jest.Mock).mockImplementation(() => socket);
    // Lịch đã nằm sẵn trong cache như khi mở từ màn chi tiết giải
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } },
    });
    queryClient.setQueryData(['tournaments', 'schedule', '42'], schedule);
    // HTTP không trả lời: mọi điểm trong nhóm test này đi qua socket
    globalThis.fetch = jest.fn(
      () => new Promise(() => undefined),
    ) as unknown as typeof fetch;
    act(() => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <QueryClientProvider client={queryClient}>
            <MatchScoreScreen
              matchId={491}
              onBack={jest.fn()}
              tournamentId="42"
            />
          </QueryClientProvider>
        </SafeAreaProvider>,
      );
    });
  });
  afterEach(() => {
    act(() => tree.unmount());
    globalThis.fetch = originalFetch;
  });

  const open = (score: unknown) =>
    act(() => {
      socket.connectAs('a');
      socket.watches[0].ack(null, { ok: true, score });
    });

  it('shows the scheduled names while connecting', () => {
    expect(shownText()).toContain('Lâm');
    expect(shownText()).toContain('Tài');
    expect(shownText()).toContain('Đang kết nối');
  });

  it('turns a waiting match into live scores without reopening', () => {
    open(waiting);
    expect(shownText()).toContain('Trận chưa bắt đầu');
    expect(total('ĐỎ')).toBe('–');

    push({
      ...wire('t2'),
      rounds: [
        { round: 1, judges: [judge('J1', 10, 9), judge('J2', 10, 8)] },
        // Phiếu không nộp vẫn mang điểm nháp 10, không được cộng vào tổng
        { round: 2, judges: [judge('J1', 9, 10), judge('J2', 10, 10, false)] },
      ],
    });
    expect(shownText()).not.toContain('Trận chưa bắt đầu');
    expect([total('ĐỎ'), total('XANH')]).toEqual([29, 27]);
    expect(shownText()).toContain('HIỆP 2');
    expect(shownText()).toContain('J2 · không nộp phiếu');
  });

  it('names the winner from the result even when the total says otherwise', () => {
    open({
      ...wire('t1'),
      status: 'finished',
      rounds: [{ round: 1, judges: [judge('J1', 10, 7)] }],
      result: { winCorner: 'BLUE', resultType: 'TKO', finishRound: 2 },
    });
    const stamps = (corner: string) =>
      tree.root.findAllByProps({ testID: `match-score-winner-${corner}` })
        .length;
    expect(stamps('XANH')).toBeGreaterThan(0);
    expect(stamps('ĐỎ')).toBe(0);
    // Tên lấy từ server khi trận đã mở, không phải tên trên lịch
    expect(shownText()).toContain('Bình');
    expect(shownText()).toContain('TKO · Hiệp 2');
  });

  it('shows technical points and deductions of each judge and in the total', () => {
    const red = { tech: 4, win: 10, pen: 0, fin: 0 };
    const blue = { tech: 1, win: 8, pen: 2, fin: 0 };
    open({
      ...wire('t1'),
      rounds: [1, 2].map(round => ({
        round,
        judges: [{ judge: 'J1', approved: true, red, blue }],
      })),
    });
    expect(shownText()).toContain('4 0 10 J1 8 2 1');
    expect(shownText()).toContain('20 TỔNG ĐIỂM 16 8 Tech 2 0 Điểm trừ 4');
  });

  it('shows the category name of the schedule, not the one saved with the score', () => {
    const score = wire('t1');
    open({ ...score, match: { ...score.match, category: 'Tên cũ' } });
    expect(shownText()).toContain('Tứ kết · Thử Nam');
    expect(shownText()).not.toContain('Tên cũ');
  });

  it('does not show 0 – 0 for a match that ended before any round was approved', () => {
    open({
      ...wire('t1'),
      status: 'finished',
      rounds: [],
      result: { winCorner: 'RED', resultType: 'KO', finishRound: 1 },
    });
    expect([total('ĐỎ'), total('XANH')]).toEqual(['–', '–']);
    expect(shownText()).toContain('trước khi có hiệp nào được duyệt điểm');
  });

  it('keeps the score and says it is reconnecting after losing the network', () => {
    open(wire('t1'));
    act(() => socket.drop());
    expect(shownText()).toContain('Đang kết nối');
    expect(total('ĐỎ')).toBe(10);
  });

  it('replaces the score when the event is hidden', () => {
    open(wire('t1'));
    act(() => socket.receive('hidden', { matchId: 491 }));
    expect(shownText()).toContain('Không xem được trận này');
    expect(shownText()).not.toContain('HIỆP');
  });
});
