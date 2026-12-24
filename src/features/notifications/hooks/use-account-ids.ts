/**
 * Hook giữ một danh sách id của tài khoản đang đăng nhập, đọc và ghi xuống máy.
 * Luồng: useNotifications, useNotificationRemoval, usePushNotifications -> file này -> notification-id-storage.
 */
import { useCallback, useEffect, useState } from 'react';

import {
  loadAccountIds,
  saveAccountIds,
  type TAccountIdList,
} from '../services/notification-id-storage';

interface IStoredIds {
  readonly userId: string;
  readonly ids: readonly string[];
}

/**
 * Trả về danh sách và hàm ghi đè. Danh sách là null khi chưa đăng nhập hoặc chưa đọc xong từ máy;
 * lúc đó chưa được ghi, tránh đè mất dữ liệu đã lưu.
 */
export function useAccountIds(
  list: TAccountIdList,
  userId: string | null,
): readonly [
  ids: readonly string[] | null,
  save: (ids: readonly string[]) => void,
] {
  const [stored, setStored] = useState<IStoredIds | null>(null);

  useEffect(() => {
    if (userId === null) {
      return undefined;
    }
    let active = true;
    loadAccountIds(list, userId).then(ids => {
      if (active) setStored({ userId, ids });
    });
    return () => {
      active = false;
    };
  }, [list, userId]);

  const save = useCallback(
    (ids: readonly string[]) => {
      if (userId === null) {
        return;
      }
      setStored({ userId, ids });
      saveAccountIds(list, userId, ids);
    },
    [list, userId],
  );

  // Vừa đổi tài khoản thì danh sách của tài khoản trước không được dùng nữa
  return [stored?.userId === userId ? stored.ids : null, save];
}
