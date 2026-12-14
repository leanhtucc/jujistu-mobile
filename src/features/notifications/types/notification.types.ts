import type { IconName } from '@jujistu/ui';

/**
 * Đích đến của một thông báo. App tự ánh xạ đích sang route nên feature này
 * không import navigation.
 */
export type NotificationTarget =
  | {
      readonly type: 'tournament';
      readonly tournamentId: string;
      readonly tab: 'Lịch thi đấu' | 'Kết quả' | 'Tổng sắp';
    }
  | { readonly type: 'missions' }
  | { readonly type: 'shop' };

export interface NotificationItem {
  readonly id: string;
  readonly icon: IconName;
  readonly title: string;
  /** Thời gian tương đối, ví dụ `Vừa xong` hoặc `2 giờ trước`. */
  readonly timeLabel: string;
  readonly target: NotificationTarget;
}
