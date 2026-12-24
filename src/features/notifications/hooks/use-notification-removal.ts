/**
 * Hook xoá thông báo khỏi trung tâm thông báo, có hoàn tác.
 * Luồng: useNotifications -> useNotificationRemoval (file này) -> useAccountIds.
 * Tin là của chung nên "xoá" chỉ ẩn trên máy này; server và người khác không bị ảnh hưởng (ADR-0023).
 */
import { useCallback, useState } from 'react';

import { addIds } from '../data/notification-selectors';
import { useAccountIds } from './use-account-ids';

export interface INotificationRemoval {
  /** Id các tin đã xoá; null khi chưa đọc xong từ máy. */
  readonly hiddenIds: readonly string[] | null;
  /** Số tin của lần xoá gần nhất còn hoàn tác được; 0 là không có gì để hoàn tác. */
  readonly undoCount: number;
  readonly remove: (ids: readonly string[]) => void;
  readonly undo: () => void;
  /** Quên lần xoá gần nhất, dùng khi mở lại trung tâm thông báo. */
  readonly clearUndo: () => void;
}

/** Danh sách tin tài khoản này đã xoá trên máy và thao tác xoá, hoàn tác. */
export function useNotificationRemoval(
  userId: string | null,
): INotificationRemoval {
  const [hiddenIds, save] = useAccountIds('hiddenIds', userId);
  const [lastRemoved, setLastRemoved] = useState<readonly string[]>([]);

  return {
    hiddenIds,
    undoCount: lastRemoved.length,
    remove: ids => {
      if (!hiddenIds) return;
      // Tin đã xoá từ trước không tính vào lần này, để hoàn tác không làm nó hiện lại
      const added = ids.filter(id => !hiddenIds.includes(id));
      setLastRemoved(added);
      save(addIds(hiddenIds, added));
    },
    undo: () => {
      if (!hiddenIds) return;
      setLastRemoved([]);
      save(hiddenIds.filter(id => !lastRemoved.includes(id)));
    },
    clearUndo: useCallback(() => setLastRemoved([]), []),
  };
}
