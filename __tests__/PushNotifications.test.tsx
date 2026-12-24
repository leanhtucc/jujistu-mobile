/** Thông báo đẩy: theo dõi giải và việc đồng bộ topic thật; chỉ giả lớp nói chuyện với Firebase. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { AppState, Linking } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotificationCenter } from '@jujistu/features/notifications';

import {
  usePushNotifications,
  type IPushNotifications,
  type IUsePushNotificationsOptions,
} from '../src/features/notifications/hooks/use-push-notifications';
import { parsePushTarget } from '../src/features/notifications/services/notification-service';
import * as messaging from '../src/features/notifications/services/push-messaging';
import { syncEventSubscriptions } from '../src/features/notifications/services/push-subscriptions';

jest.mock('../src/features/notifications/services/push-messaging', () => ({
  isPushSupported: jest.fn(),
  hasPushPermission: jest.fn(),
  requestPushPermission: jest.fn(),
  subscribeToEvent: jest.fn(),
  unsubscribeFromEvent: jest.fn(),
  listenToPush: jest.fn(),
}));

const mocked = messaging as jest.Mocked<typeof messaging>;
const stopListening = jest.fn();
const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

const flush = () =>
  act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  });
const subscribed = () => mocked.subscribeToEvent.mock.calls.map(([id]) => id);
const unsubscribed = () =>
  mocked.unsubscribeFromEvent.mock.calls.map(([id]) => id);

async function mount(overrides: Partial<IUsePushNotificationsOptions> = {}) {
  const result = {} as { current: IPushNotifications };
  function Probe(props: IUsePushNotificationsOptions) {
    result.current = usePushNotifications(props);
    return null;
  }
  let props: IUsePushNotificationsOptions = {
    userId: 'u1',
    eventIds: ['9', '41'],
    onReceived: jest.fn(),
    onOpen: jest.fn(),
    ...overrides,
  };
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(<Probe {...props} />);
  });
  mounted.push(tree);
  await flush();
  const update = async (next: Partial<IUsePushNotificationsOptions>) => {
    props = { ...props, ...next };
    act(() => tree.update(<Probe {...props} />));
    await flush();
  };
  const toggleFollow = async (id: string) => {
    act(() => {
      result.current.toggleFollow(id);
    });
    await flush();
  };
  return { props, result, toggleFollow, update };
}

beforeEach(async () => {
  Object.values(mocked)
    .filter(jest.isMockFunction)
    .forEach(mock => mock.mockReset());
  mocked.isPushSupported.mockReturnValue(true);
  mocked.hasPushPermission.mockResolvedValue(true);
  mocked.requestPushPermission.mockResolvedValue(true);
  mocked.subscribeToEvent.mockResolvedValue(undefined);
  mocked.unsubscribeFromEvent.mockResolvedValue(undefined);
  mocked.listenToPush.mockReturnValue(stopListening);
  await AsyncStorage.clear();
});
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

describe('following events', () => {
  it('follows nothing by default and never asks for permission by itself', async () => {
    const { result } = await mount();
    expect(result.current).toMatchObject({
      followedCount: 0,
      isBlocked: false,
    });
    expect(mocked.requestPushPermission).not.toHaveBeenCalled();
    expect(mocked.subscribeToEvent).not.toHaveBeenCalled();
  });

  it('receives only the followed events', async () => {
    const { result, toggleFollow } = await mount();
    await toggleFollow('41');
    expect(mocked.requestPushPermission).toHaveBeenCalledTimes(1);
    expect(subscribed()).toEqual(['41']);
    expect(result.current.isFollowing('41')).toBe(true);
    expect(result.current.isFollowing('9')).toBe(false);

    await toggleFollow('9');
    expect(subscribed()).toEqual(['41', '9']);
    expect(result.current.followedCount).toBe(2);

    await toggleFollow('41');
    expect(unsubscribed()).toEqual(['41']);
    expect(result.current.isFollowing('41')).toBe(false);
  });

  it('follows nothing and reports the block when permission is denied', async () => {
    mocked.hasPushPermission.mockResolvedValue(false);
    mocked.requestPushPermission.mockResolvedValue(false);
    const { result, toggleFollow } = await mount();
    expect(result.current.isBlocked).toBe(false);
    await toggleFollow('41');
    expect(result.current).toMatchObject({ followedCount: 0, isBlocked: true });
    expect(mocked.subscribeToEvent).not.toHaveBeenCalled();
  });

  it('is kept after a restart without subscribing twice', async () => {
    await (await mount()).toggleFollow('41');
    mocked.subscribeToEvent.mockClear();
    const { result } = await mount();
    expect(result.current.isFollowing('41')).toBe(true);
    expect(mocked.subscribeToEvent).not.toHaveBeenCalled();
  });

  it('reports a permission revoked in the settings and resumes once granted again', async () => {
    await (await mount()).toggleFollow('41');
    mocked.subscribeToEvent.mockClear();
    mocked.hasPushPermission.mockResolvedValue(false);
    const { result } = await mount();
    expect(result.current).toMatchObject({ followedCount: 1, isBlocked: true });
    expect(unsubscribed()).toEqual(['41']);

    mocked.hasPushPermission.mockResolvedValue(true);
    // Quay lại app từ Cài đặt; preset của React Native đã thay AppState bằng mock
    const [, onChange] = jest
      .mocked(AppState.addEventListener)
      .mock.calls.at(-1)!;
    act(() => onChange('active'));
    await flush();
    expect(result.current.isBlocked).toBe(false);
    expect(subscribed()).toEqual(['41']);
  });

  it('drops every event at once', async () => {
    const { result, toggleFollow } = await mount();
    await toggleFollow('41');
    await toggleFollow('9');
    act(() => result.current.unfollowAll());
    await flush();
    expect(unsubscribed()).toEqual(['41', '9']);
    expect(result.current.followedCount).toBe(0);
    expect((await mount()).result.current.followedCount).toBe(0);
  });

  it('reloads the event list for an event that is not in it yet', async () => {
    const { props, toggleFollow, update } = await mount();
    await toggleFollow('50');
    expect(props.onReceived).toHaveBeenCalledTimes(1);
    await update({ eventIds: ['9', '41', '50'] });
    expect(subscribed()).toEqual(['50']);
  });
});

describe('topic sync', () => {
  it('drops an event that left the list and waits while the list is loading', async () => {
    const first = await mount();
    await first.toggleFollow('9');
    await first.toggleFollow('41');

    const { result, update } = await mount({ eventIds: undefined });
    expect(mocked.unsubscribeFromEvent).not.toHaveBeenCalled();
    await update({ eventIds: ['41', '50'] });
    expect(unsubscribed()).toEqual(['9']);
    expect(subscribed()).toEqual(['9', '41']);
    expect(result.current.followedCount).toBe(1);
  });

  it('drops the topics on sign-out and restores them on sign-in', async () => {
    const { toggleFollow, update } = await mount();
    await toggleFollow('41');
    await update({ userId: null, eventIds: undefined });
    expect(unsubscribed()).toEqual(['41']);

    mocked.subscribeToEvent.mockClear();
    await update({ userId: 'u1', eventIds: ['9', '41'] });
    expect(subscribed()).toEqual(['41']);
  });

  it('moves the topics to the events followed by the new account', async () => {
    const { result, toggleFollow, update } = await mount();
    await toggleFollow('41');
    await update({ userId: 'u2' });
    expect(result.current.followedCount).toBe(0);
    expect(unsubscribed()).toEqual(['41']);

    mocked.subscribeToEvent.mockClear();
    await update({ userId: 'u1' });
    expect(result.current.isFollowing('41')).toBe(true);
    expect(subscribed()).toEqual(['41']);
  });

  it('retries only the topics that failed', async () => {
    mocked.subscribeToEvent.mockImplementation(async id => {
      if (id === '9') throw new Error('offline');
    });
    await syncEventSubscriptions(['9', '41']);
    mocked.subscribeToEvent.mockReset().mockResolvedValue(undefined);
    await syncEventSubscriptions(['9', '41']);
    expect(subscribed()).toEqual(['9']);
  });

  it('remembers a topic before subscribing so it can be dropped after a crash', async () => {
    let saved: string | null = null;
    mocked.subscribeToEvent.mockImplementation(async () => {
      saved = await AsyncStorage.getItem('notifications.pushEventIds');
    });
    await syncEventSubscriptions(['41']);
    expect(saved).toBe('["41"]');
  });
});

describe('push messages', () => {
  it('opens the target of the pressed notification', async () => {
    const { props } = await mount();
    const [listeners] = mocked.listenToPush.mock.calls[0];
    listeners.onOpened({ event_id: '41', type: 'RESULT' });
    expect(props.onOpen).toHaveBeenCalledWith({
      type: 'tournament',
      tournamentId: '41',
      tab: 'Kết quả',
    });
    listeners.onReceived();
    expect(props.onReceived).toHaveBeenCalledTimes(1);
  });

  it('reads the string payload sent by the backend', () => {
    const tournament = { type: 'tournament', tournamentId: '41' };
    expect(
      parsePushTarget({ event_id: '41', athlete_id: '', match_id: '' }),
    ).toEqual(tournament);
    expect(parsePushTarget({ event_id: '41', athlete_id: '240' })).toEqual({
      type: 'athlete',
      athleteId: '240',
    });
    expect(
      parsePushTarget({ event_id: '41', athlete_id: '240', match_id: '7' }),
    ).toEqual(tournament);
    expect(parsePushTarget({})).toBeNull();
  });
});

describe('followed events in the notification centre', () => {
  const render = (push?: IPushNotifications) => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}
        >
          <NotificationCenter
            items={[]}
            onClose={jest.fn()}
            onRemove={jest.fn()}
            onRemoveAll={jest.fn()}
            onUndoRemove={jest.fn()}
            undoCount={0}
            onSelect={jest.fn()}
            push={push}
            visible
          />
        </SafeAreaProvider>,
      );
    });
    mounted.push(tree);
    return tree;
  };
  const push: IPushNotifications = {
    isSupported: true,
    isBlocked: false,
    followedCount: 0,
    isFollowing: () => false,
    toggleFollow: jest.fn(),
    unfollowAll: jest.fn(),
  };
  const textOf = (tree: ReactTestRenderer.ReactTestRenderer) =>
    JSON.stringify(tree.toJSON());

  it('is hidden on a device without push support', () => {
    expect(textOf(render())).not.toContain('Theo dõi giải');
    expect(textOf(render({ ...push, isSupported: false }))).not.toContain(
      'Theo dõi giải',
    );
  });

  it('explains how to follow, then offers to drop every event', () => {
    const none = render(push);
    expect(textOf(none)).toContain('Theo dõi giải');
    expect(
      none.root.findAllByProps({ testID: 'notification-unfollow-all' }),
    ).toHaveLength(0);

    const some = render({ ...push, followedCount: 3 });
    expect(textOf(some)).toContain('Đang theo dõi 3 giải.');
    act(() =>
      some.root
        .findAllByProps({ testID: 'notification-unfollow-all' })[0]
        .props.onPress(),
    );
    expect(push.unfollowAll).toHaveBeenCalled();
  });

  it('links to the system settings when notifications are blocked', () => {
    const openSettings = jest
      .spyOn(Linking, 'openSettings')
      .mockResolvedValue(undefined);
    const tree = render({ ...push, isBlocked: true });
    act(() =>
      tree.root
        .findAllByProps({ testID: 'notification-open-settings' })[0]
        .props.onPress(),
    );
    expect(openSettings).toHaveBeenCalled();
  });
});
