import type { TIconName } from '@jujistu/ui';

/**
 * Đích đến của một thông báo. App tự ánh xạ đích sang route nên feature này
 * không import navigation.
 */
export type TNotificationTarget =
  | {
      readonly type: 'tournament';
      readonly tournamentId: string;
      /** Không có thì màn giải mở tab mặc định. */
      readonly tab?: 'Lịch thi đấu' | 'Kết quả';
    }
  | { readonly type: 'athlete'; readonly athleteId: string };

export interface INotificationItem {
  readonly id: string;
  readonly icon: TIconName;
  readonly title: string;
  readonly body: string;
  /** Tên giải ra thông báo, để phân biệt các tiêu đề giống nhau như "Kết quả ngày 1". */
  readonly eventName: string;
  /** Thời điểm đăng (epoch ms). */
  readonly createdAt: number;
  readonly target: TNotificationTarget;
}

/** Giải đấu dưới góc nhìn của thông báo: đủ để chọn giải cần tải tin. */
export interface INotificationEvent {
  readonly id: string;
  readonly name: string;
  readonly isEnded: boolean;
  /** Thời điểm bắt đầu (epoch ms); 0 khi server trả sai định dạng. */
  readonly startsAt: number;
}
