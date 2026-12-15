// Kiểu và dữ liệu tĩnh cho màn Home (chưa lấy từ API).
// Các section trong `../components` dùng các hằng này làm giá trị mặc định cho prop.
import type { ImageSourcePropType } from 'react-native';
import type { TIconName } from '@jujistu/ui';

export type THomeMode = 'guest' | 'authenticated';

export interface IHomeEventItem {
  readonly id: string;
  readonly image: ImageSourcePropType;
  readonly ticketImage: ImageSourcePropType;
  readonly title: string;
}

export interface IHomeHeroSlide {
  readonly id: string;
  readonly tag: string;
  readonly tagVariant: 'accent' | 'neutral' | 'solid';
  readonly title: string;
  readonly meta: string;
  readonly image: ImageSourcePropType;
  readonly actionType: 'youtube' | 'athlete' | 'shop' | 'tournament';
}

export interface IHomeShortcut {
  readonly key:
    | 'tournaments'
    | 'results'
    | 'tickets'
    | 'videos'
    | 'clubs'
    | 'rankings'
    | 'minigame';
  readonly label: string;
  readonly iconName: TIconName;
}

export interface IUpcomingCountdown {
  readonly days: string;
  readonly hours: string;
  readonly minutes: string;
  readonly seconds: string;
}

export interface IHomeUpcomingTournament {
  readonly id: string;
  readonly overline: string;
  readonly name: string;
  readonly venue: string;
  readonly ticketNotice: string;
  readonly countdown: IUpcomingCountdown;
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
  readonly belt: 'white' | 'blue' | 'purple' | 'brown' | 'black';
  readonly degrees: number;
  readonly image: ImageSourcePropType;
}

export interface IHomeProductHighlight {
  readonly id: string;
  readonly name: string;
  /** Mô tả phụ (chất liệu, kiểu dáng). */
  readonly sub: string;
  readonly price: number;
  /** Giá gốc trước khi giảm. */
  readonly oldPrice?: number;
  readonly tag?: string;
  readonly image: ImageSourcePropType;
}

export interface IHomeVideoItem {
  readonly id: string;
  readonly title: string;
  readonly duration?: string;
  readonly meta?: string;
  readonly isLive?: boolean;
  readonly image: ImageSourcePropType;
}

export interface IHomeNewsItem {
  readonly id: string;
  readonly category?: string;
  readonly title?: string;
  readonly description: string;
  readonly date: string;
  readonly image: ImageSourcePropType;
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
  {
    key: 'clubs',
    label: 'CLB',
    iconName: 'usersThree',
  },
  {
    key: 'rankings',
    label: 'BXH',
    iconName: 'ranking',
  },
  {
    key: 'minigame',
    label: 'Mini game',
    iconName: 'gameController',
  },
];

export const HOME_UPCOMING_TOURNAMENT: IHomeUpcomingTournament = {
  id: 'cup-hanoi-2026',
  overline: 'GIẢI TIẾP THEO · MỞ RỘNG',
  name: 'Cúp Jujitsu Hà Nội mở rộng 2026',
  venue: 'Nhà thi đấu Trịnh Hoài Đức · Hà Nội · 24–26/10',
  ticketNotice: 'Vé đã mở bán · từ 150.000₫',
  countdown: {
    days: '16',
    hours: '12',
    minutes: '13',
    seconds: '08',
  },
  banner: require('../../../../assets/image/events/cup_hanoi_arena.jpg'),
};

export const HOME_RECENT_RECAP: IHomeRecentRecap = {
  id: 'nat26-recap',
  overline: 'VỪA KẾT THÚC · 30/09',
  name: 'Giải vô địch Jujitsu Quốc gia 2026',
  standings: [
    { rank: '1', team: 'Thái Nguyên', gold: 11, silver: 8, bronze: 7 },
    { rank: '2', team: 'TP.HCM', gold: 7, silver: 10, bronze: 15 },
    { rank: '3', team: 'Hà Nội', gold: 6, silver: 4, bronze: 5 },
  ],
};

export const HOME_HERO_SLIDES: ReadonlyArray<IHomeHeroSlide> = [
  {
    id: 'hero-faceoff',
    tag: 'SẮP DIỄN RA',
    tagVariant: 'accent',
    title: 'Cúp Hà Nội mở rộng 24–26/10',
    meta: 'Vé đã mở bán · từ 150.000đ',
    image: require('../../../../assets/image/banners/hero_faceoff.jpg'),
    actionType: 'tournament',
  },
  {
    id: 'hero-live-finals',
    tag: 'TRỰC TIẾP',
    tagVariant: 'accent',
    title: 'Chung kết Newaza NoGi tối nay',
    meta: 'YouTube · Jujitsu Việt Nam TV',
    image: require('../../../../assets/image/banners/hero_live_finals.jpg'),
    actionType: 'youtube',
  },
  {
    id: 'hero-shop-gi',
    tag: 'SHOP',
    tagVariant: 'solid',
    title: 'Gi Sen Vàng Pro đã lên kệ',
    meta: 'Giảm 15% trong tháng 10',
    image: require('../../../../assets/image/banners/hero_shop_gi.jpg'),
    actionType: 'shop',
  },
];

export const HOME_TICKET_SESSIONS: ReadonlyArray<ITicketSession> = [
  {
    id: 'sess-1',
    date: '24/10',
    dayOfWeek: 'THỨ BẢY',
    title: 'Ngày 1 · Newaza Gi',
    shortKind: 'Newaza Gi',
    time: '08:00',
    openTime: '07:30',
    venue: 'Nhà thi đấu Trịnh Hoài Đức · Hà Nội',
    fromPrice: 150000,
    zones: [
      { name: 'VIP sát thảm', left: 12, total: 50, percent: 24, isLow: false },
      { name: 'Khán đài A', left: 28, total: 67, percent: 42, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 312,
        total: 390,
        percent: 80,
        isLow: false,
      },
    ],
  },
  {
    id: 'sess-2',
    date: '25/10',
    dayOfWeek: 'CHỦ NHẬT',
    title: 'Ngày 2 · Newaza NoGi',
    shortKind: 'Newaza NoGi',
    time: '08:00',
    openTime: '07:30',
    venue: 'Nhà thi đấu Trịnh Hoài Đức · Hà Nội',
    fromPrice: 150000,
    zones: [
      { name: 'VIP sát thảm', left: 10, total: 50, percent: 20, isLow: false },
      { name: 'Khán đài A', left: 24, total: 67, percent: 36, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 271,
        total: 390,
        percent: 70,
        isLow: false,
      },
    ],
  },
  {
    id: 'sess-3',
    date: '26/10',
    dayOfWeek: 'THỨ HAI',
    title: 'Đêm chung kết · Duo',
    shortKind: 'Chung kết',
    time: '18:30',
    openTime: '17:45',
    venue: 'Nhà thi đấu Trịnh Hoài Đức · Hà Nội',
    fromPrice: 200000,
    zones: [
      { name: 'VIP sát thảm', left: 4, total: 50, percent: 8, isLow: true },
      { name: 'Khán đài A', left: 15, total: 67, percent: 22, isLow: false },
      {
        name: 'Khán đài B · C',
        left: 38,
        total: 390,
        percent: 10,
        isLow: false,
      },
    ],
  },
];

export const HOME_ATHLETE_SPOTLIGHT: IHomeAthleteSpotlight = {
  id: 'ath-duc-anh',
  overline: 'HÀNH TRÌNH VĐV',
  name: 'Trần Đức Anh',
  career: '10 năm · 65 trận · 10 HCV',
  belt: 'brown',
  degrees: 2,
  image: require('../../../../assets/image/avatars/athlete_ducanh_action.jpg'),
};

export const HOME_FEATURED_PRODUCTS: ReadonlyArray<IHomeProductHighlight> = [
  {
    id: 'gi-pro',
    name: 'Gi thi đấu Sen Vàng Pro',
    sub: 'Pearl weave 450 gsm · Trắng',
    price: 2450000,
    oldPrice: 2890000,
    tag: '-15%',
    image: require('../../../../assets/image/banners/hero_shop_gi.jpg'),
  },
  {
    id: 'rash',
    name: 'Rashguard Giải Quốc gia 2026',
    sub: 'Dài tay · In thăng hoa',
    price: 690000,
    tag: 'MỚI',
    image: require('../../../../assets/image/banners/hero_faceoff.jpg'),
  },
  {
    id: 'short',
    name: 'Quần grappling NoGi',
    sub: 'Co giãn 4 chiều',
    price: 550000,
    tag: 'CÒN 3',
    image: require('../../../../assets/image/banners/hero_live_finals.jpg'),
  },
];

export const HOME_FEATURED_VIDEOS: ReadonlyArray<IHomeVideoItem> = [
  {
    id: 'vod-final-69',
    title: 'Chung kết NoGi 69 kg: Đức Anh vs Minh Khoa',
    duration: '07:15',
    meta: '21 N lượt xem · 7 ngày trước',
    image: require('../../../../assets/image/banners/hero_faceoff.jpg'),
  },
  {
    id: 'vod-nat-recap',
    title: 'Toàn cảnh Giải vô địch Quốc gia 2026',
    duration: '12:40',
    meta: '15 N lượt xem · 6 ngày trước',
    image: require('../../../../assets/image/events/national_arena_bg.jpg'),
  },
  {
    id: 'vod-rules',
    title: 'Newaza, Fighting, Contact khác nhau thế nào?',
    duration: '06:02',
    meta: '8,4 N lượt xem · 2 tuần trước',
    image: require('../../../../assets/image/events/cup_hanoi_arena.jpg'),
  },
];

export const HOME_NEWS: ReadonlyArray<IHomeNewsItem> = [
  {
    id: 'news-nat26',
    category: 'KẾT QUẢ',
    title: 'Thái Nguyên nhất toàn đoàn Giải vô địch Quốc gia 2026',
    description: 'Thái Nguyên nhất toàn đoàn Giải vô địch Quốc gia 2026',
    date: '30/09/2026',
    image: require('../../../../assets/image/events/national_arena_bg.jpg'),
  },
  {
    id: 'news-hn26',
    category: 'GIẢI ĐẤU',
    title: 'Cúp Hà Nội mở rộng 2026 mở đăng ký từ 10/10',
    description: 'Cúp Hà Nội mở rộng 2026 mở đăng ký từ 10/10',
    date: '06/10/2026',
    image: require('../../../../assets/image/events/cup_hanoi_arena.jpg'),
  },
  {
    id: 'news-ath-da',
    category: 'HỒ SƠ',
    title: 'Trần Đức Anh: 10 năm từ CLB phường đến ngôi vô địch',
    description: 'Trần Đức Anh: 10 năm từ CLB phường đến ngôi vô địch',
    date: '02/10/2026',
    image: require('../../../../assets/image/avatars/athlete_ducanh_action.jpg'),
  },
];
