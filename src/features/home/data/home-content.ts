// Kiểu dữ liệu của màn Home và phần nội dung cố định: lối tắt, slide dự phòng, buổi thi có vé (mô phỏng).
// Dữ liệu còn lại lấy từ API qua `../services/home-service.ts`.
import type { ImageSourcePropType } from 'react-native';
import type { TIconName } from '@jujistu/ui';
import { upcomingSessionDay } from '@jujistu/shared/utils/upcoming-session-day';

export type THomeMode = 'guest' | 'authenticated';

export interface IHomeEventItem {
  readonly id: string;
  readonly image: ImageSourcePropType;
  readonly ticketImage: ImageSourcePropType;
  readonly title: string;
}

export type THomeSlideLink =
  | { readonly type: 'tournament' | 'athlete'; readonly id: string }
  | { readonly type: 'shop' | 'videos' }
  | { readonly type: 'url'; readonly url: string };

export interface IHomeHeroSlide {
  readonly id: string;
  readonly tag?: string;
  readonly title: string;
  readonly image: ImageSourcePropType;
  /** Đích khi bấm; không có thì slide chỉ để xem. */
  readonly link?: THomeSlideLink;
}

export interface IHomeShortcut {
  readonly key: 'tournaments' | 'results' | 'tickets' | 'videos';
  readonly label: string;
  readonly iconName: TIconName;
}

export interface IHomeUpcomingTournament {
  readonly id: string;
  readonly overline: string;
  readonly name: string;
  readonly venue: string;
  /** Thời điểm bắt đầu (epoch ms), dùng cho đồng hồ đếm ngược. */
  readonly startsAt: number;
  readonly banner: ImageSourcePropType;
}

export interface IStandingRow {
  readonly rank: string;
  readonly team: string;
  readonly gold: number;
  readonly silver: number;
  readonly bronze: number;
}

export interface IHomeRecentRecap {
  /** Id của giải vừa kết thúc. */
  readonly id: string;
  readonly overline: string;
  readonly name: string;
  readonly standings: ReadonlyArray<IStandingRow>;
}

export interface ITicketZone {
  readonly name: string;
  readonly left: number;
  readonly total: number;
  /** Phần trăm chỗ còn lại, dùng làm độ dài thanh tiến độ. */
  readonly percent: number;
  /** Sắp hết chỗ: thanh và số chỗ hiện màu đỏ. */
  readonly isLow: boolean;
}

export interface ITicketSession {
  readonly id: string;
  readonly date: string;
  readonly dayOfWeek: string;
  readonly title: string;
  readonly shortKind: string;
  readonly time: string;
  readonly openTime: string;
  readonly venue: string;
  readonly fromPrice: number;
  readonly zones: ReadonlyArray<ITicketZone>;
}

export interface IHomeAthleteSpotlight {
  readonly id: string;
  readonly overline: string;
  readonly name: string;
  readonly career: string;
  /** Không có ảnh thì card hiện chữ cái đầu của tên. */
  readonly image?: ImageSourcePropType;
}

export interface IHomeProductHighlight {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly tag?: string;
  readonly image: ImageSourcePropType;
}

export interface IHomeVideoItem {
  readonly id: string;
  readonly title: string;
  readonly meta?: string;
  readonly image: ImageSourcePropType;
}

export interface IHomeNewsItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly date: string;
  readonly image: ImageSourcePropType;
  /** Tin về một VĐV thì mở hồ sơ VĐV đó. */
  readonly athleteId?: string;
  readonly tournamentId?: string;
  readonly isResult: boolean;
}

/** Nội dung động của Home; phần nào server chưa có thì null hoặc rỗng. */
export interface IHomeFeed {
  readonly upcoming: IHomeUpcomingTournament | null;
  readonly recap: IHomeRecentRecap | null;
  readonly spotlight: IHomeAthleteSpotlight | null;
  readonly videos: readonly IHomeVideoItem[];
  readonly news: readonly IHomeNewsItem[];
}

export const HOME_SHORTCUTS: ReadonlyArray<IHomeShortcut> = [
  {
    key: 'tournaments',
    label: 'Lịch giải',
    iconName: 'calendarCheck',
  },
  {
    key: 'results',
    label: 'Kết quả',
    iconName: 'medal',
  },
  {
    key: 'tickets',
    label: 'Vé',
    iconName: 'ticket',
  },
  {
    key: 'videos',
    label: 'Video',
    iconName: 'youtubeLogo',
  },
];

/** Slide hiện khi chưa có banner từ server; ảnh cục bộ nên khởi động không phải chờ mạng (ADR-0009). */
export const HOME_FALLBACK_SLIDES: readonly IHomeHeroSlide[] = [
  {
    id: 'fallback-shop',
    tag: 'SHOP',
    title: 'Võ phục và phụ kiện Jujitsu',
    image: require('../../../../assets/image/banners/hero_shop_gi.jpg'),
    link: { type: 'shop' },
  },
  {
    id: 'fallback-videos',
    tag: 'VIDEO',
    title: 'Xem lại các trận đấu và highlight',
    image: require('../../../../assets/image/banners/hero_faceoff.jpg'),
    link: { type: 'videos' },
  },
];

/** Vé mô phỏng; giữ khớp với `TICKET_EVENT` của feature tickets để bấm sang màn mua vé không lệch. */
export const HOME_TICKET_SESSIONS: ReadonlyArray<ITicketSession> = [
  {
    id: 'sess-1',
    ...upcomingSessionDay(0),
    title: 'Chung kết Newaza NoGi',
    shortKind: 'Chung kết NoGi',
    time: '19:30',
    openTime: '18:45',
    venue: 'Cung thể thao Tiên Sơn · Đà Nẵng',
    fromPrice: 150000,
    zones: [
      { name: 'VIP sát thảm', left: 3, total: 16, percent: 19, isLow: true },
      { name: 'Khán đài A', left: 14, total: 32, percent: 44, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 46,
        total: 390,
        percent: 12,
        isLow: false,
      },
    ],
  },
  {
    id: 'sess-2',
    ...upcomingSessionDay(1),
    title: 'Contact · vòng loại đến chung kết',
    shortKind: 'Contact',
    time: '08:00',
    openTime: '07:30',
    venue: 'Cung thể thao Tiên Sơn · Đà Nẵng',
    fromPrice: 150000,
    zones: [
      { name: 'VIP sát thảm', left: 11, total: 16, percent: 69, isLow: false },
      { name: 'Khán đài A', left: 26, total: 32, percent: 81, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 258,
        total: 390,
        percent: 66,
        isLow: false,
      },
    ],
  },
  {
    id: 'sess-3',
    ...upcomingSessionDay(2),
    title: 'Duo Classic · Lễ bế mạc',
    shortKind: 'Duo · Bế mạc',
    time: '18:30',
    openTime: '17:45',
    venue: 'Cung thể thao Tiên Sơn · Đà Nẵng',
    fromPrice: 150000,
    zones: [
      { name: 'VIP sát thảm', left: 6, total: 16, percent: 38, isLow: false },
      { name: 'Khán đài A', left: 19, total: 32, percent: 59, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 64,
        total: 390,
        percent: 16,
        isLow: false,
      },
    ],
  },
];
