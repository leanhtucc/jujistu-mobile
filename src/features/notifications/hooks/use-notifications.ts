/**
 * Hook của trung tâm thông báo: danh sách từ server, trạng thái đã đọc trên máy và việc mở/đóng.
 * Luồng: MainNavigator -> useNotifications (file này) -> notification-service và notification-id-storage.
 * Không điều hướng ở đây: `select` chỉ báo đích đến cho app shell.
 */
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  addIds,
  mergeNotifications,
  selectNotificationEvents,
  selectVisibleNotifications,
} from '../data/notification-selectors';
import {
  listAnnouncementsApi,
  listNotificationEventsApi,
} from '../services/notification-service';
import { loadReadIds, saveReadIds } from '../services/notification-id-storage';
import { useNotificationRemoval } from './use-notification-removal';
import {
  usePushNotifications,
  type IPushNotifications,
} from './use-push-notifications';
import type {
  INotificationEvent,
  INotificationItem,
  TNotificationTarget,
} from '../types/notification.types';

// Query key của thông báo; `all` dùng để làm mới cả danh sách giải lẫn tin từng giải
const notificationKeys = {
  all: ['notifications'] as const,
  events: ['notifications', 'events'] as const,
  announcements: (eventId: string) =>
    ['notifications', 'announcements', eventId] as const,
};

const NO_EVENTS: readonly INotificationEvent[] = [];
const NO_ITEMS: readonly INotificationItem[] = [];

export interface IUseNotificationsResult {
  readonly items: readonly INotificationItem[];
  /** Đang tải và chưa có mục nào để hiện. */
  readonly isLoading: boolean;
  /** Không tải được gì; một vài giải lỗi thì vẫn hiện tin của các giải khác. */
  readonly isError: boolean;
  readonly retry: () => void;
  readonly hasUnread: boolean;
  /** Công tắc nhận thông báo đẩy. */
  readonly push: IPushNotifications;
  /** Xoá một tin khỏi danh sách trên máy này. */
  readonly remove: (item: INotificationItem) => void;
  /** Xoá mọi tin hiện có, kể cả tin cũ chưa hiện vì vượt giới hạn danh sách. */
  readonly removeAll: () => void;
  /** Số tin vừa xoá còn hoàn tác được. */
  readonly undoCount: number;
  readonly undoRemove: () => void;
  readonly isOpen: boolean;
  /** Mở trung tâm thông báo, tải lại danh sách và đánh dấu mọi mục đang hiện là đã đọc. */
  readonly open: () => void;
  readonly close: () => void;
  /** Đóng trung tâm thông báo và báo thông báo dẫn tới đâu. */
  readonly select: (
    item: INotificationItem,
    onNavigate?: (target: TNotificationTarget) => void,
  ) => void;
}

/**
 * Thông báo của ban tổ chức cho người dùng đã đăng nhập; `enabled` false thì không gọi API.
 * `onOpenPush` nhận đích đến khi người dùng bấm một thông báo đẩy.
 */
export function useNotifications(
  enabled: boolean,
  onOpenPush?: (target: TNotificationTarget) => void,
): IUseNotificationsResult {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  // null khi chưa đọc xong bộ nhớ máy: chưa biết đã đọc gì nên chưa hiện chấm đỏ
  const [readIds, setReadIds] = useState<readonly string[] | null>(null);

  // Tải danh sách giải, rồi tải tin của từng giải còn liên quan
  const events = useQuery({
    queryKey: notificationKeys.events,
    queryFn: ({ signal }) => listNotificationEventsApi(signal),
    enabled,
  });
  const activeEvents = useMemo(
    () => selectNotificationEvents(events.data ?? NO_EVENTS, Date.now()),
    [events.data],
  );
  const feed = useQueries({
    queries: activeEvents.map(event => ({
      queryKey: notificationKeys.announcements(event.id),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        listAnnouncementsApi(event, signal),
      enabled,
    })),
    combine: combineAnnouncements,
  });
  const { hiddenIds, undoCount, clearUndo, ...removal } =
    useNotificationRemoval();
  // Chưa biết tin nào đã xoá thì chưa hiện gì, tránh tin đã xoá nháy lên
  const items = useMemo(
    () =>
      hiddenIds ? selectVisibleNotifications(feed.items, hiddenIds) : NO_ITEMS,
    [feed.items, hiddenIds],
  );

  // Đọc id đã đọc một lần khi hook mount
  useEffect(() => {
    let mounted = true;
    loadReadIds().then(ids => {
      if (mounted) setReadIds(ids);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Trung tâm đang mở thì mọi mục đang hiện, kể cả mục vừa tải thêm, đều thành đã đọc
  useEffect(() => {
    if (!isOpen || !readIds) {
      return;
    }
    const next = addIds(
      readIds,
      items.map(item => item.id),
    );
    if (next !== readIds) {
      setReadIds(next);
      saveReadIds(next);
    }
  }, [isOpen, items, readIds]);

  const hasUnread = useMemo(() => {
    const known = new Set(readIds);
    return readIds !== null && items.some(item => !known.has(item.id));
  }, [items, readIds]);

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: notificationKeys.all });
  }, [queryClient]);
  // Tin đẩy tới lúc app đang mở thì tải lại danh sách để chấm đỏ hiện ngay
  const push = usePushNotifications({
    signedIn: enabled,
    eventIds: events.data && activeEvents.map(event => event.id),
    onReceived: refresh,
    onOpen: onOpenPush,
  });
  const open = useCallback(() => {
    setIsOpen(true);
    clearUndo();
    refresh();
  }, [clearUndo, refresh]);
  const close = useCallback(() => setIsOpen(false), []);
  // Chọn thông báo: đóng trung tâm rồi để app shell điều hướng theo `item.target`
  const select = useCallback(
    (
      item: INotificationItem,
      onNavigate?: (target: TNotificationTarget) => void,
    ) => {
      setIsOpen(false);
      onNavigate?.(item.target);
    },
    [],
  );

  const isEmpty = items.length === 0;
  return {
    items,
    isLoading:
      isEmpty && (events.isFetching || feed.isFetching || hiddenIds === null),
    isError: isEmpty && (events.isError || feed.isError),
    retry: refresh,
    hasUnread,
    push,
    remove: item => removal.remove([item.id]),
    removeAll: () => removal.remove(feed.items.map(item => item.id)),
    undoCount,
    undoRemove: removal.undo,
    isOpen,
    open,
    close,
    select,
  };
}

interface IAnnouncementQuery {
  readonly data?: readonly INotificationItem[];
  readonly isFetching: boolean;
  readonly isError: boolean;
}

/** Gộp kết quả các query theo giải; để ngoài hook cho tham chiếu ổn định, `combine` không chạy lại mỗi render. */
function combineAnnouncements(queries: readonly IAnnouncementQuery[]) {
  return {
    items: mergeNotifications(queries.map(query => query.data)),
    isFetching: queries.some(query => query.isFetching),
    isError: queries.some(query => query.isError),
  };
}
