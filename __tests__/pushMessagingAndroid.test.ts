/** Lớp Firebase trên Android; Jest chạy như iOS nên nạp thẳng file `.android` và giả thư viện native. */
type TModule =
  typeof import('../src/features/notifications/services/push-messaging.android');

const mockFirebase = {
  getInitialNotification: jest.fn(),
  getMessaging: jest.fn(),
  onMessage: jest.fn(),
  onNotificationOpenedApp: jest.fn(),
  setBackgroundMessageHandler: jest.fn(),
  subscribeToTopic: jest.fn(),
  unsubscribeFromTopic: jest.fn(),
};
jest.mock('@react-native-firebase/messaging', () => mockFirebase);

const POST_NOTIFICATIONS = 'android.permission.POST_NOTIFICATIONS';
const request = jest.fn();
const INSTANCE = { app: 'default' };

/** Nạp lại module với một phiên bản Android, vì module đọc cấu hình ngay khi nạp. */
function load(version = 34): TModule {
  let module!: TModule;
  jest.isolateModules(() => {
    jest.doMock('react-native', () => ({
      PermissionsAndroid: {
        PERMISSIONS: { POST_NOTIFICATIONS },
        RESULTS: { GRANTED: 'granted' },
        request,
      },
      Platform: { Version: version },
    }));
    module = require('../src/features/notifications/services/push-messaging.android');
  });
  return module;
}

beforeEach(() => {
  Object.values(mockFirebase).forEach(mock => mock.mockReset());
  mockFirebase.getMessaging.mockReturnValue(INSTANCE);
  mockFirebase.getInitialNotification.mockResolvedValue(null);
  mockFirebase.onMessage.mockReturnValue(jest.fn());
  mockFirebase.onNotificationOpenedApp.mockReturnValue(jest.fn());
});

describe('push messaging on Android', () => {
  it('is unsupported, without crashing, in a build without Firebase config', () => {
    mockFirebase.getMessaging.mockImplementation(() => {
      throw new Error("No Firebase App '[DEFAULT]' has been created");
    });
    const push = load();
    expect(push.isPushSupported()).toBe(false);
    expect(mockFirebase.setBackgroundMessageHandler).not.toHaveBeenCalled();
    push.listenToPush({ onReceived: jest.fn(), onOpened: jest.fn() })();
    expect(mockFirebase.onMessage).not.toHaveBeenCalled();
  });

  it('uses the topic name agreed with the backend', async () => {
    const push = load();
    await push.subscribeToEvent('41');
    await push.unsubscribeFromEvent('9');
    expect(mockFirebase.subscribeToTopic).toHaveBeenCalledWith(
      INSTANCE,
      'event_41',
    );
    expect(mockFirebase.unsubscribeFromTopic).toHaveBeenCalledWith(
      INSTANCE,
      'event_9',
    );
  });

  it('asks for permission only from Android 13', async () => {
    request.mockResolvedValue('denied');
    expect(await load(32).requestPushPermission()).toBe(true);
    expect(request).not.toHaveBeenCalled();
    expect(await load(33).requestPushPermission()).toBe(false);
    expect(request).toHaveBeenCalledWith(POST_NOTIFICATIONS);
  });

  it('reports the notification that started the app', async () => {
    mockFirebase.getInitialNotification.mockResolvedValue({
      data: { event_id: '41' },
    });
    const onOpened = jest.fn();
    load().listenToPush({ onReceived: jest.fn(), onOpened });
    await Promise.resolve();
    await Promise.resolve();
    expect(onOpened).toHaveBeenCalledWith({ event_id: '41' });
  });
});
