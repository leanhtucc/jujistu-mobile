/** Trung tâm thông báo: hook thật và component thật, chỉ giả `apiRequest`. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NotificationCenter,
  useNotifications,
  type IUseNotificationsResult,
} from '@jujistu/features/notifications';
import { apiRequest, TOURNAMENT_API_PATHS } from '@jujistu/shared/services/api';
import { AppButton } from '@jujistu/ui';

import {
  makeAnnouncementDto,
  makeEventDto,
} from './__mocks__/data/notifications';

jest.mock('@jujistu/shared/services/api', () => ({
  ...jest.requireActual('@jujistu/shared/services/api'),
  apiRequest: jest.fn(),
}));

const mockApi = apiRequest as jest.Mock;
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/** Trả lời theo path; giá trị là Error thì request thất bại. */
function serve(routes: Record<string, unknown>) {
  mockApi.mockImplementation(async (path: string) => {
    const body = routes[path];
    if (body === undefined || body instanceof Error) {
      throw body ?? new Error(`Unexpected request: ${path}`);
    }
    return body;
  });
}

const EVENTS = [
  makeEventDto({ id: 41, status: 'LIVE' }),
  makeEventDto({ id: 9, status: 'UPCOMING', name: 'Giải B' }),
];
const OLD = makeAnnouncementDto({
  id: 'old',
  type: 'RESULT',
  created_at: '2026-12-01T00:00:00.000Z',
});
const NEW = makeAnnouncementDto({ id: 'new' });

const flush = () =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  });

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

/** Dựng hook cùng NotificationCenter như MainNavigator. */
async function mount(userId: string | null = 'u1', onNavigate = jest.fn()) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const result = {} as { current: IUseNotificationsResult };
  function Harness({ account }: { readonly account: string | null }) {
    const notifications = useNotifications(account);
    result.current = notifications;
    return (
      <NotificationCenter
        isError={notifications.isError}
        isLoading={notifications.isLoading}
        items={notifications.items}
        onClose={notifications.close}
        onRetry={notifications.retry}
        onRemove={notifications.remove}
        onRemoveAll={notifications.removeAll}
        onSelect={item => notifications.select(item, onNavigate)}
        onUndoRemove={notifications.undoRemove}
        undoCount={notifications.undoCount}
        visible={notifications.isOpen}
      />
    );
  }
  const element = (account: string | null) => (
    <QueryClientProvider client={client}>
      <SafeAreaProvider initialMetrics={metrics}>
        <Harness account={account} />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(element(userId));
  });
  mounted.push(tree);
  await flush();
  const has = (testID: string) =>
    tree.root.findAllByProps({ testID }).length > 0;
  const press = (label: string) =>
    act(() =>
      tree.root
        .findAllByProps({ accessibilityLabel: label })[0]
        .props.onPress(),
    );
  const switchTo = async (account: string | null) => {
    act(() => tree.update(element(account)));
    await flush();
  };
  return { has, onNavigate, press, result, switchTo, tree };
}

beforeAll(() => notifyManager.setScheduler(fn => fn()));
beforeEach(() => AsyncStorage.clear());
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  mockApi.mockReset();
});

describe('notification centre', () => {
  it('merges the announcements of every event, newest first', async () => {
    serve({
      [TOURNAMENT_API_PATHS.events]: EVENTS,
      [TOURNAMENT_API_PATHS.announcements('41')]: [OLD],
      [TOURNAMENT_API_PATHS.announcements('9')]: [NEW],
    });
    const { result } = await mount();
    expect(result.current.items.map(item => item.id)).toEqual(['new', 'old']);
  });

  it('keeps the other events when one of them fails', async () => {
    serve({
      [TOURNAMENT_API_PATHS.events]: EVENTS,
      [TOURNAMENT_API_PATHS.announcements('41')]: new Error('500'),
      [TOURNAMENT_API_PATHS.announcements('9')]: [NEW],
    });
    const { result } = await mount();
    expect(result.current.items.map(item => item.id)).toEqual(['new']);
    expect(result.current.isError).toBe(false);
  });

  it('shows an error with a working retry when nothing loads', async () => {
    serve({ [TOURNAMENT_API_PATHS.events]: new Error('offline') });
    const { has, tree, result } = await mount();
    act(() => result.current.open());
    await flush();
    expect(has('notification-error')).toBe(true);

    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [NEW],
    });
    act(() => tree.root.findByType(AppButton).props.onPress());
    await flush();
    expect(has('notification-new')).toBe(true);
  });

  it('clears the unread dot on open and remembers it after a restart', async () => {
    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [OLD],
    });
    const first = await mount();
    expect(first.result.current.hasUnread).toBe(true);
    act(() => first.result.current.open());
    await flush();
    expect(first.result.current.hasUnread).toBe(false);

    // Lần mở app sau: tin cũ vẫn là đã đọc, có tin mới thì chấm đỏ hiện lại
    const second = await mount();
    expect(second.result.current.items).toHaveLength(1);
    expect(second.result.current.hasUnread).toBe(false);

    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [NEW, OLD],
    });
    const third = await mount();
    expect(third.result.current.hasUnread).toBe(true);
  });

  it('reloads when opened and marks the arriving news as read', async () => {
    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [],
    });
    const { result } = await mount();
    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [NEW],
    });
    act(() => result.current.open());
    await flush();
    expect(result.current.items).toHaveLength(1);
    expect(result.current.hasUnread).toBe(false);
  });

  it('closes and reports where a notification leads', async () => {
    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [OLD],
    });
    const { has, onNavigate, result, tree } = await mount();
    act(() => result.current.open());
    await flush();
    act(() =>
      tree.root
        .findAllByProps({ testID: 'notification-old' })[0]
        .props.onPress(),
    );
    expect(onNavigate).toHaveBeenCalledWith({
      type: 'tournament',
      tournamentId: '41',
      tab: 'Kết quả',
    });
    expect(has('notification-old')).toBe(false);
  });

  describe('removing', () => {
    const ids = (result: { current: IUseNotificationsResult }) =>
      result.current.items.map(item => item.id);
    const open = async () => {
      const view = await mount();
      act(() => view.result.current.open());
      await flush();
      return view;
    };
    beforeEach(() =>
      serve({
        [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
        [TOURNAMENT_API_PATHS.announcements('41')]: [
          { ...NEW, title: 'Tin mới' },
          { ...OLD, title: 'Tin cũ' },
        ],
      }),
    );

    it('removes one item for good without opening it', async () => {
      const { onNavigate, press, result } = await open();
      press('Xóa thông báo Tin mới');
      expect(ids(result)).toEqual(['old']);
      expect(onNavigate).not.toHaveBeenCalled();
      await flush();
      expect(ids((await mount()).result)).toEqual(['old']);
    });

    it('brings back only the last removal', async () => {
      const { press, result } = await open();
      press('Xóa thông báo Tin mới');
      press('Xóa tất cả');
      press('Xóa');
      expect(ids(result)).toEqual([]);
      expect(result.current.undoCount).toBe(1);
      press('Hoàn tác');
      expect(ids(result)).toEqual(['old']);
      await flush();
      expect(ids((await mount()).result)).toEqual(['old']);
    });

    it('asks before removing everything', async () => {
      const { has, press, result } = await open();
      press('Xóa tất cả');
      expect(ids(result)).toHaveLength(2);
      press('Hủy');
      expect(ids(result)).toHaveLength(2);
      press('Xóa tất cả');
      press('Xóa');
      expect(has('notification-empty')).toBe(true);
    });

    it('forgets the question and the undo once closed', async () => {
      const { press, result, tree } = await open();
      const shown = (label: string) =>
        tree.root.findAllByProps({ accessibilityLabel: label }).length > 0;
      press('Xóa thông báo Tin mới');
      expect(shown('Hoàn tác')).toBe(true);
      press('Xóa tất cả');
      act(() => result.current.close());
      act(() => result.current.open());
      await flush();
      expect(shown('Hoàn tác')).toBe(false);
      expect(shown('Hủy')).toBe(false);
      expect(shown('Xóa tất cả')).toBe(true);
    });
  });

  it('keeps read and removed news apart for each account', async () => {
    serve({
      [TOURNAMENT_API_PATHS.events]: [EVENTS[0]],
      [TOURNAMENT_API_PATHS.announcements('41')]: [NEW, OLD],
    });
    const { press, result, switchTo } = await mount('u1');
    act(() => result.current.open());
    await flush();
    press('Xóa tất cả');
    press('Xóa');
    act(() => result.current.close());
    expect(result.current.items).toEqual([]);

    await switchTo(null);
    await switchTo('u2');
    expect(result.current.items).toHaveLength(2);
    expect(result.current.hasUnread).toBe(true);

    await switchTo('u1');
    expect(result.current.items).toEqual([]);
  });

  it('does not call the API for a guest', async () => {
    const { result } = await mount(null);
    expect(mockApi).not.toHaveBeenCalled();
    expect(result.current.hasUnread).toBe(false);
  });
});
