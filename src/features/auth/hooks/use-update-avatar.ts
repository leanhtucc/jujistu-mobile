/**
 * Luồng đổi ảnh đại diện, tầng hook.
 * ProfileScreen -> useUpdateAvatar (file này) -> trình chọn ảnh -> uploadAvatarApi -> updateProfileApi.
 * Không gọi HTTP (thuộc service) và không hiển thị lỗi, thông báo (thuộc màn hình).
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { launchImageLibrary } from 'react-native-image-picker';

import { updateProfileApi, uploadAvatarApi } from '../services/auth-service';
import type { IAvatarImage, IUserProfile } from '../types/auth.types';
import { toAuthError } from './auth-error-message';
import { authQueryKeys } from './auth-query-keys';

// Ảnh hiện lớn nhất 96dp, 1024px là đủ nét và nhỏ hơn nhiều so với giới hạn 4 MB của backend
const AVATAR_MAX_PX = 1024;
const AVATAR_QUALITY = 0.8;

type TAvatarAction = 'change' | 'remove';

export interface IUseUpdateAvatarResult {
  /** Mở trình chọn ảnh rồi lưu luôn; trả null khi người dùng không chọn ảnh nào. */
  changeAvatar: () => Promise<IUserProfile | null>;
  removeAvatar: () => Promise<IUserProfile | null>;
  isSubmitting: boolean;
  error: Error | null;
}

/** Mở trình chọn ảnh của hệ điều hành; người dùng hủy thì trả null, trình chọn lỗi thì ném lỗi. */
async function pickAvatarImage(): Promise<IAvatarImage | null> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    maxWidth: AVATAR_MAX_PX,
    maxHeight: AVATAR_MAX_PX,
    quality: AVATAR_QUALITY,
  });
  if (result.errorCode) {
    throw new Error(result.errorCode);
  }

  const asset = result.assets?.[0];
  if (!asset?.uri) {
    return null;
  }
  return {
    uri: asset.uri,
    type: asset.type ?? 'image/jpeg',
    name: asset.fileName ?? 'avatar.jpg',
  };
}

/** Hook đổi, xóa ảnh đại diện; thành công thì ghi user mới vào cache currentUser để cả app hiện ảnh mới. */
export function useUpdateAvatar(): IUseUpdateAvatarResult {
  const queryClient = useQueryClient();

  // Chọn ảnh nằm trong mutation để hai nút bị khóa cả lúc trình chọn đang mở
  const mutation = useMutation<IUserProfile | null, Error, TAvatarAction>({
    mutationFn: async action => {
      try {
        if (action === 'remove') {
          return await updateProfileApi({ avatarUrl: null });
        }
        const image = await pickAvatarImage();
        if (!image) {
          return null;
        }
        const avatarUrl = await uploadAvatarApi(image);
        return await updateProfileApi({ avatarUrl });
      } catch (error) {
        throw toAuthError(error, 'updateAvatar');
      }
    },
    onSuccess: user => {
      // null là người dùng hủy chọn ảnh: hồ sơ không đổi
      if (user) {
        queryClient.setQueryData<IUserProfile>(
          authQueryKeys.currentUser(),
          user,
        );
      }
    },
  });

  // Bọc mutateAsync để màn hình nhận hàm ổn định
  const { mutateAsync } = mutation;
  const changeAvatar = useCallback(() => mutateAsync('change'), [mutateAsync]);
  const removeAvatar = useCallback(() => mutateAsync('remove'), [mutateAsync]);

  return {
    changeAvatar,
    removeAvatar,
    isSubmitting: mutation.isPending,
    error: mutation.error,
  };
}
