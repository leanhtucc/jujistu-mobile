import { ProfileScreen } from '@jujistu/features/auth';
import { AppButton, AppConfirmSheet, AppInputField } from '@jujistu/ui';
import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import { launchImageLibrary } from 'react-native-image-picker';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { authQueryKeys } from '../src/features/auth/hooks/auth-query-keys';
import {
  deleteAccountApi,
  updateProfileApi,
  uploadAvatarApi,
} from '../src/features/auth/services/auth-service';
import type { IUserProfile } from '../src/features/auth/types/auth.types';

jest.mock('../src/features/auth/services/auth-service', () => ({
  deleteAccountApi: jest.fn(),
  updateProfileApi: jest.fn(),
  uploadAvatarApi: jest.fn(),
}));

const mockedDelete = deleteAccountApi as jest.Mock;
const mockedUpdate = updateProfileApi as jest.Mock;
const mockedUpload = uploadAvatarApi as jest.Mock;
const mockedPicker = launchImageLibrary as jest.Mock;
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

function renderProfile(user: IUserProfile = USER) {
  const queryClient = new QueryClient({
    // gcTime vô hạn: không để bộ hẹn giờ dọn cache giữ Jest không thoát được
    defaultOptions: {
      mutations: { gcTime: Infinity, retry: false },
      queries: { gcTime: Infinity },
    },
  });
  const goBack = jest.fn();
  const hasPendingOrder = jest.fn().mockResolvedValue(false);
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
          <ProfileScreen
            goBack={goBack}
            hasPendingOrder={hasPendingOrder}
            user={user}
          />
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
  const button = (label: string) =>
    tree.root
      .findAllByType(AppButton)
      .find(node => node.props.accessibilityLabel === label)!;
  const press = (label: string) =>
    act(async () => button(label).props.onPress());
  const confirmSheet = () => tree.root.findByType(AppConfirmSheet).props;
  const saveButton = () => button('Lưu hồ sơ');
  const save = () => press('Lưu hồ sơ');
  const hasText = (text: string) =>
    tree.root.findAll(node => node.props.children === text).length > 0;
  return {
    button,
    confirmSheet,
    fieldValue,
    goBack,
    hasPendingOrder,
    hasText,
    press,
    queryClient,
    save,
    saveButton,
    type,
  };
}

describe('ProfileScreen', () => {
  beforeEach(() => {
    mockedDelete.mockReset().mockResolvedValue(undefined);
    mockedUpdate.mockReset();
    mockedUpload.mockReset();
    mockedPicker.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('xóa tài khoản phải qua bảng xác nhận; bấm Hủy thì không gọi API', async () => {
    const screen = renderProfile();
    screen.queryClient.setQueryData(authQueryKeys.currentUser(), USER);

    await screen.press('Xóa tài khoản');
    expect(screen.confirmSheet().visible).toBe(true);
    act(() => screen.confirmSheet().onCancel());
    expect(screen.confirmSheet().visible).toBe(false);
    expect(mockedDelete).not.toHaveBeenCalled();

    await screen.press('Xóa tài khoản');
    await act(async () => screen.confirmSheet().onConfirm());
    expect(mockedDelete).toHaveBeenCalledTimes(1);
    expect(
      screen.queryClient.getQueryData(authQueryKeys.currentUser()),
    ).toBeNull();
  });

  it('còn đơn chờ thanh toán thì không xóa và nói rõ lý do', async () => {
    const screen = renderProfile();
    screen.hasPendingOrder.mockResolvedValueOnce(true);

    await screen.press('Xóa tài khoản');
    await act(async () => screen.confirmSheet().onConfirm());

    expect(mockedDelete).not.toHaveBeenCalled();
    expect(
      screen.hasText(
        'Bạn còn đơn chờ thanh toán. Hãy thanh toán hoặc hủy đơn trước khi xóa tài khoản',
      ),
    ).toBe(true);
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

  describe('ảnh đại diện', () => {
    const PHOTO = 'https://cdn.test/a.jpg';
    const ASSET = {
      uri: 'file:///cache/a.jpg',
      type: 'image/jpeg',
      fileName: 'a.jpg',
    };

    it('chọn ảnh thì upload, lưu luôn, giữ chữ đang gõ và báo Lưu ảnh thành công', async () => {
      jest.useFakeTimers();
      const updated = { ...USER, avatarUrl: PHOTO };
      mockedPicker.mockResolvedValueOnce({ assets: [ASSET] });
      mockedUpload.mockResolvedValueOnce(PHOTO);
      mockedUpdate.mockResolvedValueOnce(updated);
      const screen = renderProfile();
      screen.type(0, 'Tên đang gõ');

      await screen.press('Đổi ảnh đại diện');

      expect(mockedUpload).toHaveBeenCalledWith({
        uri: ASSET.uri,
        type: ASSET.type,
        name: ASSET.fileName,
      });
      expect(mockedUpdate).toHaveBeenCalledWith({ avatarUrl: PHOTO });
      expect(
        screen.queryClient.getQueryData(authQueryKeys.currentUser()),
      ).toEqual(updated);
      expect(screen.hasText('Lưu ảnh thành công')).toBe(true);
      expect(screen.fieldValue(0)).toBe('Tên đang gõ');
    });

    it('hủy chọn ảnh thì không gọi API, không báo gì', async () => {
      mockedPicker.mockResolvedValueOnce({ didCancel: true });
      const screen = renderProfile();

      await screen.press('Đổi ảnh đại diện');

      expect(mockedUpload).not.toHaveBeenCalled();
      expect(mockedUpdate).not.toHaveBeenCalled();
      expect(screen.hasText('Lưu ảnh thành công')).toBe(false);
      expect(
        screen.queryClient.getQueryData(authQueryKeys.currentUser()),
      ).toBeUndefined();
    });

    it.each([
      ['trình chọn ảnh lỗi', { errorCode: 'others' }, undefined],
      ['upload lỗi', { assets: [ASSET] }, new Error('Request failed')],
    ])(
      '%s thì hiện câu lỗi, không lưu hồ sơ',
      async (_name, picked, failure) => {
        mockedPicker.mockResolvedValueOnce(picked);
        if (failure) mockedUpload.mockRejectedValueOnce(failure);
        const screen = renderProfile();

        await screen.press('Đổi ảnh đại diện');

        expect(screen.hasText('Không thể lưu ảnh. Vui lòng thử lại')).toBe(
          true,
        );
        expect(mockedUpdate).not.toHaveBeenCalled();
      },
    );

    it('nút Xóa ảnh chỉ có khi đã có ảnh, bấm thì gửi null', async () => {
      jest.useFakeTimers();
      expect(renderProfile().button('Xóa ảnh đại diện')).toBeUndefined();

      mockedUpdate.mockResolvedValueOnce({ ...USER, avatarUrl: null });
      const screen = renderProfile({ ...USER, avatarUrl: PHOTO });
      await screen.press('Xóa ảnh đại diện');

      expect(mockedUpdate).toHaveBeenCalledWith({ avatarUrl: null });
      expect(screen.hasText('Xóa ảnh thành công')).toBe(true);
    });
  });
});
