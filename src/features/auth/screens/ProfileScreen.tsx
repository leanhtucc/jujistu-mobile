import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import {
  AppAvatar,
  AppButton,
  AppConfirmSheet,
  AppHeader,
  AppInputField,
  AppToast,
} from '@jujistu/ui';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PHONE_ERROR_MESSAGE, PHONE_PATTERN } from '../data/auth-validation';
import { useDeleteAccount } from '../hooks/use-delete-account';
import { useUpdateAvatar } from '../hooks/use-update-avatar';
import { useUpdateProfile } from '../hooks/use-update-profile';
import type { IUserProfile } from '../types/auth.types';

// Backend giới hạn họ tên 100 ký tự
const NAME_MAX = 100;
// Thông báo lưu thành công tự ẩn sau 2,4 giây, bằng toast ở màn Nhiệm vụ
const TOAST_MS = 2400;

export interface IProfileScreenProps {
  readonly user: IUserProfile;
  readonly goBack: () => void;
  /** Còn đơn hàng hoặc đơn vé chờ thanh toán không; còn thì chưa cho xóa tài khoản. */
  readonly hasPendingOrder: () => Promise<boolean>;
}

/** Màn hồ sơ cá nhân, mở khi bấm vào tên ở header Home. */
export function ProfileScreen({
  user,
  goBack,
  hasPendingOrder,
}: IProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const savedPhone = user.phone ?? '';

  // Chữ đang gõ trong hai ô nhập, lúc mở màn lấy sẵn từ user
  const [fullName, setFullName] = useState(user.displayName);
  const [phone, setPhone] = useState(savedPhone);
  const [validationError, setValidationError] = useState<string | null>(null);
  // Câu báo thành công đang hiện; null là không hiện
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // Hook gọi API; lỗi nhập sai được ưu tiên hiện trước lỗi từ API
  const {
    updateProfile,
    isSubmitting: isSavingProfile,
    error,
    clearError,
  } = useUpdateProfile();
  const errorMessage = validationError ?? error?.message;

  // Ảnh lưu riêng, ngay khi chọn; lưu hồ sơ, lưu ảnh và xóa tài khoản khóa lẫn nhau
  const {
    changeAvatar,
    removeAvatar,
    isSubmitting: isSavingAvatar,
    error: avatarError,
  } = useUpdateAvatar();

  // Bảng hỏi lại trước khi xóa; xóa xong user về null nên màn này tự bị gỡ
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const {
    deleteAccount,
    isSubmitting: isDeleting,
    error: deleteError,
  } = useDeleteAccount(hasPendingOrder);
  const isSubmitting = isSavingProfile || isSavingAvatar || isDeleting;

  // Giá trị đã làm sạch: bỏ khoảng trắng thừa, dùng để so sánh và gửi đi
  const nextName = fullName.trim();
  const nextPhone = phone.replace(/\s/g, '');

  // Có sửa gì so với bản đã lưu không?
  const nameChanged = nextName !== user.displayName;
  const phoneChanged = nextPhone !== savedPhone;

  // Nút Lưu chỉ sáng khi có tên, có ít nhất một thay đổi và không đang lưu
  const canSubmit =
    nextName.length > 0 && (nameChanged || phoneChanged) && !isSubmitting;

  // Thông báo vừa hiện thì hẹn giờ để tự ẩn; rời màn hoặc ẩn sớm thì hủy hẹn
  useEffect(() => {
    if (!savedMessage) return;
    const timer = setTimeout(() => setSavedMessage(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [savedMessage]);

  // Đổi hoặc xóa ảnh rồi báo thành công; người dùng hủy chọn ảnh (null) thì không báo gì
  const handleAvatar = async (
    save: () => Promise<IUserProfile | null>,
    message: string,
  ) => {
    Keyboard.dismiss();
    setSavedMessage(null);
    try {
      if (await save()) setSavedMessage(message);
    } catch {
      // Lỗi đã nằm trong state của hook, màn hình đọc qua `avatarError`
    }
  };

  // Bấm Lưu: kiểm tra trước, đúng thì gọi API, làm mới hai ô rồi báo thành công
  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (nextName.length > NAME_MAX) {
      setValidationError(`Họ và tên tối đa ${NAME_MAX} ký tự`);
      return;
    }
    // Xóa trống số đã lưu cũng rơi vào đây vì backend chưa cho xóa số
    if (phoneChanged && !PHONE_PATTERN.test(nextPhone)) {
      setValidationError(PHONE_ERROR_MESSAGE);
      return;
    }

    try {
      // Chỉ gửi trường đã đổi
      const savedUser = await updateProfile({
        displayName: nameChanged ? nextName : undefined,
        phone: phoneChanged ? nextPhone : undefined,
      });
      // Hiện đúng dữ liệu server vừa trả về
      setFullName(savedUser.displayName);
      setPhone(savedUser.phone ?? '');
      setSavedMessage('Cập nhật hồ sơ thành công');
    } catch {
      // Lỗi đã nằm trong state của hook, màn hình đọc qua `error`
    }
  };

  // Bấm xác nhận xóa: đóng bảng hỏi rồi gọi API
  const handleDelete = async () => {
    setConfirmDeleteVisible(false);
    try {
      await deleteAccount();
    } catch {
      // Lỗi đã nằm trong state của hook, màn hình đọc qua `deleteError`
    }
  };

  // Người dùng gõ lại thì ghi chữ mới, xóa lỗi cũ và ẩn thông báo cũ
  const handleChange = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setValidationError(null);
    setSavedMessage(null);
    if (error) clearError();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Đứng yên, không cuộn theo nội dung */}
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={goBack}
        title="Hồ sơ cá nhân"
      />

      {/* Bàn phím mở thì co lại, để ScrollView bên trong cuộn được */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.column}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.avatar}>
            <AppAvatar
              name={fullName}
              size={96}
              source={user.avatarUrl ? { uri: user.avatarUrl } : undefined}
            />
            <View style={styles.avatarActions}>
              <AppButton
                accessibilityLabel="Đổi ảnh đại diện"
                disabled={isSubmitting}
                label="Đổi ảnh"
                loading={isSavingAvatar}
                onPress={() => handleAvatar(changeAvatar, 'Lưu ảnh thành công')}
                size="sm"
                variant="secondaryDark"
              />
              {user.avatarUrl ? (
                <AppButton
                  accessibilityLabel="Xóa ảnh đại diện"
                  appearance="ghost"
                  disabled={isSubmitting}
                  label="Xóa ảnh"
                  onPress={() =>
                    handleAvatar(removeAvatar, 'Xóa ảnh thành công')
                  }
                  size="sm"
                  variant="secondaryDark"
                />
              ) : null}
            </View>
            {avatarError ? (
              <Text accessibilityLiveRegion="polite" style={styles.error}>
                {avatarError.message}
              </Text>
            ) : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email (không đổi được)</Text>
            <Text style={styles.email}>{user.email}</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Họ và tên</Text>
            <AppInputField
              accessibilityLabel="Họ và tên"
              autoCapitalize="words"
              autoComplete="name"
              disabled={isSubmitting}
              error={Boolean(errorMessage)}
              leadingIcon="user"
              onChangeText={handleChange(setFullName)}
              placeholder="Họ và tên"
              size="md"
              value={fullName}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Số điện thoại</Text>
            <AppInputField
              accessibilityLabel="Số điện thoại"
              autoComplete="tel"
              disabled={isSubmitting}
              error={Boolean(errorMessage)}
              keyboardType="phone-pad"
              leadingIcon="phone"
              onChangeText={handleChange(setPhone)}
              placeholder="Số điện thoại"
              size="md"
              value={phone}
            />
          </View>

          {errorMessage ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}

          <AppButton
            accessibilityLabel="Lưu hồ sơ"
            disabled={!canSubmit}
            label="Lưu"
            loading={isSavingProfile}
            onPress={handleSubmit}
            size="md"
          />

          <AppButton
            accessibilityLabel="Xóa tài khoản"
            disabled={isSubmitting}
            label="Xóa tài khoản"
            loading={isDeleting}
            onPress={() => {
              Keyboard.dismiss();
              setSavedMessage(null);
              setConfirmDeleteVisible(true);
            }}
            size="md"
            variant="secondaryDark"
          />
          {deleteError ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {deleteError.message}
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <AppConfirmSheet
        confirmLabel="Xóa tài khoản"
        message="Hồ sơ, danh sách theo dõi và số dư Xu sẽ bị xóa, không lấy lại được. Vé và đơn hàng đã thanh toán được giữ để đối soát."
        onCancel={() => setConfirmDeleteVisible(false)}
        onConfirm={handleDelete}
        title="Xóa tài khoản?"
        visible={confirmDeleteVisible}
      />

      {/* Nổi đè lên header, không chặn thao tác bấm nút quay lại bên dưới */}
      {savedMessage ? (
        <View
          pointerEvents="none"
          style={[styles.toast, { top: insets.top + 6 }]}
        >
          <AppToast
            icon="bellRinging"
            message={savedMessage}
            status="success"
            styleVariant="style2"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', gap: 12 },
  avatarActions: { flexDirection: 'row', gap: 12 },
  column: {
    gap: 20,
    paddingBottom: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  email: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  error: { ...dsTypography.body, color: semanticColors.text.error },
  field: { gap: 8 },
  keyboard: { flex: 1 },
  label: { ...dsTypography.body, color: semanticColors.text.secondary },
  root: {
    backgroundColor: semanticColors.background.canvas,
    flex: 1,
  },
  toast: { left: 16, position: 'absolute', right: 16 },
});
