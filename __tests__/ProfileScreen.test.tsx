import { ProfileScreen } from '@jujistu/features/auth';
import { AppButton, AppInputField } from '@jujistu/ui';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { authQueryKeys } from '../src/features/auth/hooks/auth-query-keys';
import { updateProfileApi } from '../src/features/auth/services/auth-service';

jest.mock('../src/features/auth/services/auth-service', () => ({
  updateProfileApi: jest.fn(),
}));

const mockedUpdate = updateProfileApi as jest.Mock;
const USER = {
  id: 'us_1',
  email: 'user@gmail.com',
  displayName: 'Nguyễn Văn A',
  phone: '0987654321',
};
const SUCCESS_MESSAGE = 'Cập nhật hồ sơ thành công';
const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

function renderProfile() {
  const queryClient = new QueryClient({
    // gcTime vô hạn: không để bộ hẹn giờ dọn cache giữ Jest không thoát được
    defaultOptions: {
      mutations: { gcTime: Infinity, retry: false },
      queries: { gcTime: Infinity },
    },
  });
  const goBack = jest.fn();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
          <ProfileScreen goBack={goBack} user={USER} />
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  const type = (index: 0 | 1, value: string) =>
    act(() => {
      tree.root.findAllByType(AppInputField)[index].props.onChangeText(value);
    });
  const fieldValue = (index: 0 | 1) =>
    tree.root.findAllByType(AppInputField)[index].props.value;
  const saveButton = () => tree.root.findByType(AppButton);
  const save = () => act(async () => saveButton().props.onPress());
  const hasText = (text: string) =>
    tree.root.findAll(node => node.props.children === text).length > 0;
  return { fieldValue, goBack, hasText, queryClient, save, saveButton, type };
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    mockedUpdate.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('chỉ gửi trường đã đổi, ghi user mới vào cache, ở lại màn và báo thành công', async () => {
    jest.useFakeTimers();
    const updated = { ...USER, displayName: 'Nguyễn Văn B' };
    mockedUpdate.mockResolvedValueOnce(updated);
    const screen = renderProfile();

    screen.type(0, '  Nguyễn Văn B ');
    await screen.save();

    expect(mockedUpdate).toHaveBeenCalledWith({
      displayName: 'Nguyễn Văn B',
      phone: undefined,
    });
    expect(
      screen.queryClient.getQueryData(authQueryKeys.currentUser()),
    ).toEqual(updated);
    expect(screen.goBack).not.toHaveBeenCalled();
    expect(screen.fieldValue(0)).toBe('Nguyễn Văn B');
    expect(screen.hasText(SUCCESS_MESSAGE)).toBe(true);

    act(() => jest.advanceTimersByTime(2400));
    expect(screen.hasText(SUCCESS_MESSAGE)).toBe(false);
  });

  it('chỉ đổi số điện thoại thì gửi số đã bỏ khoảng trắng, không gửi tên', async () => {
    jest.useFakeTimers();
    mockedUpdate.mockResolvedValueOnce({ ...USER, phone: '0912345678' });
    const screen = renderProfile();

    screen.type(1, '0912 345 678');
    await screen.save();

    expect(mockedUpdate).toHaveBeenCalledWith({
      displayName: undefined,
      phone: '0912345678',
    });
    expect(screen.fieldValue(1)).toBe('0912345678');
  });

  it('khoá nút Lưu khi chưa đổi gì hoặc tên chỉ có khoảng trắng', () => {
    const screen = renderProfile();
    expect(screen.saveButton().props.disabled).toBe(true);

    screen.type(0, '   ');
    expect(screen.saveButton().props.disabled).toBe(true);
  });

  it.each(['123', ''])(
    'số điện thoại "%s" thì báo lỗi và không gọi API',
    async phone => {
      const screen = renderProfile();

      screen.type(1, phone);
      await screen.save();

      expect(screen.hasText('Số điện thoại không hợp lệ (8–15 chữ số)')).toBe(
        true,
      );
      expect(mockedUpdate).not.toHaveBeenCalled();
    },
  );

  it('API lỗi thì hiện câu lỗi, ở lại màn và không đổi cache; gõ lại thì hết lỗi', async () => {
    const message = 'Không thể cập nhật hồ sơ. Vui lòng thử lại';
    mockedUpdate.mockRejectedValueOnce(new Error('PROFILE_CACHE_UNAVAILABLE'));
    const screen = renderProfile();

    screen.type(0, 'Nguyễn Văn B');
    await screen.save();

    expect(screen.hasText(message)).toBe(true);
    expect(screen.hasText(SUCCESS_MESSAGE)).toBe(false);
    expect(
      screen.queryClient.getQueryData(authQueryKeys.currentUser()),
    ).toBeUndefined();

    screen.type(0, 'Nguyễn Văn C');
    expect(screen.hasText(message)).toBe(false);
  });
});
