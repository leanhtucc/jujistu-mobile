/** Thông báo đẩy: hook, công tắc và việc đồng bộ topic thật; chỉ giả lớp nói chuyện với Firebase. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Linking } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotificationCenter } from '@jujistu/features/notifications';
import { AppToggle } from '@jujistu/ui';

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
    signedIn: true,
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
  const toggle = async (enabled: boolean) => {
    act(() => {
      result.current.setEnabled(enabled);
    });
    await flush();
  };
  return { props, result, toggle, update };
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

describe('push switch', () => {
  it('is off by default and never asks for permission by itself', async () => {
    const { result } = await mount();
    expect(result.current.isEnabled).toBe(false);
    expect(mocked.requestPushPermission).not.toHaveBeenCalled();
    expect(mocked.subscribeToEvent).not.toHaveBeenCalled();
  });

  it('subscribes when turned on and unsubscribes when turned off', async () => {
    const { result, toggle } = await mount();
    await toggle(true);
    expect(result.current.isEnabled).toBe(true);
    expect(subscribed()).toEqual(['9', '41']);

    await toggle(false);
    expect(result.current.isEnabled).toBe(false);
    expect(unsubscribed()).toEqual(['9', '41']);
  });

  it('stays off and reports the block when permission is denied', async () => {
    mocked.requestPushPermission.mockResolvedValue(false);
    const { result, toggle } = await mount();
    await toggle(true);
    expect(result.current).toMatchObject({ isEnabled: false, isBlocked: true });
    expect(mocked.subscribeToEvent).not.toHaveBeenCalled();
  });

  it('is still on after a restart without subscribing twice', async () => {
    await (await mount()).toggle(true);
    mocked.subscribeToEvent.mockClear();
    const { result } = await mount();
    expect(result.current.isEnabled).toBe(true);
    expect(mocked.subscribeToEvent).not.toHaveBeenCalled();
  });

  it('turns off when the permission was revoked in the system settings', async () => {
    await (await mount()).toggle(true);
    mocked.hasPushPermission.mockResolvedValue(false);
    const { result } = await mount();
    expect(result.current.isEnabled).toBe(false);
    expect(unsubscribed()).toEqual(['9', '41']);
  });
});

describe('topic sync', () => {
  it('follows the event list and waits while it is loading', async () => {
    await (await mount()).toggle(true);
    mocked.subscribeToEvent.mockClear();

    const { update } = await mount({ eventIds: undefined });
    expect(mocked.unsubscribeFromEvent).not.toHaveBeenCalled();
    await update({ eventIds: ['41', '50'] });
    expect(subscribed()).toEqual(['50']);
    expect(unsubscribed()).toEqual(['9']);
  });

  it('drops the topics on sign-out and restores them on sign-in', async () => {
    const { toggle, update } = await mount();
    await toggle(true);
    await update({ signedIn: false, eventIds: undefined });
    expect(unsubscribed()).toEqual(['9', '41']);

    mocked.subscribeToEvent.mockClear();
    await update({ signedIn: true, eventIds: ['9', '41'] });
    expect(subscribed()).toEqual(['9', '41']);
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

describe('push row in the notification centre', () => {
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
    isEnabled: false,
    isBlocked: false,
    setEnabled: jest.fn(),
  };

  it('is hidden on a device without push support', () => {
    expect(render().root.findAllByType(AppToggle)).toHaveLength(0);
    expect(
      render({ ...push, isSupported: false }).root.findAllByType(AppToggle),
    ).toHaveLength(0);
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
