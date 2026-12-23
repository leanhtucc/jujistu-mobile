// Kiểu dữ liệu của màn Home và phần nội dung cố định: lối tắt, slide dự phòng.
// Dữ liệu còn lại lấy từ API qua `../services/home-service.ts`.
import type { ImageSourcePropType } from 'react-native';
import type { TIconName } from '@jujistu/ui';

export type THomeMode = 'guest' | 'authenticated';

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
  /** Giá niêm yết, chỉ có khi cao hơn `price`; hiện gạch ngang cạnh giá bán. */
  readonly originalPrice?: number;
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
