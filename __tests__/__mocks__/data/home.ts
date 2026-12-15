/**
 * Home flow fixtures (test-only).
 * Flow: HomeScreen -> header (guest | signed-in) -> feed sections (recap, featured
 * videos, spotlight, products, news).
 * Covers: guest vs signed-in header props, empty vs populated sections, and edge text
 * lengths or missing optional fields. Fake data only; images are remote URIs so no asset
 * is required.
 * Not here: the real seed content (see `home-content.ts`).
 */
import type { IHomeHeaderProps } from '@jujistu/features/home/components/HomeHeader';
import type {
  IHomeAthleteSpotlight,
  IHomeNewsItem,
  IHomeProductHighlight,
  IHomeRecentRecap,
  IHomeVideoItem,
  IStandingRow,
} from '@jujistu/features/home/data/home-content';

const IMAGE = { uri: 'https://example.test/home/fixture.jpg' };

/** Title far beyond any card width, to exercise `numberOfLines` truncation. */
export const HOME_LONG_TITLE =
  'Giải vô địch Jujitsu Quốc gia mở rộng toàn quốc lần thứ nhất tranh Cúp Sen Vàng dành cho các câu lạc bộ trẻ và vận động viên chuyên nghiệp 2026';

/** Signed-in header: unread notifications, large coin balance. */
export const HOME_HEADER_SIGNED_IN: IHomeHeaderProps = {
  dateText: 'THỨ SÁU · 01/01',
  userName: 'Người Dùng Thử',
  coinBalance: 1234567,
  hasUnreadNotifications: true,
};

/** Signed-in header edge case: zero coins, nothing unread, very long name. */
export const HOME_HEADER_SIGNED_IN_EMPTY: IHomeHeaderProps = {
  dateText: 'THỨ BẢY · 02/01',
  userName: 'Nguyễn Thị Rất Dài Tên Để Kiểm Tra Cắt Chữ',
  coinBalance: 0,
  hasUnreadNotifications: false,
};

/** Standings table with only one team (shortest populated recap). */
export const HOME_STANDING_SINGLE: readonly IStandingRow[] = [
  { rank: '1', team: 'CLB Thử Nghiệm', gold: 1, silver: 0, bronze: 0 },
];

/** Recap with standings, including a long team name and zero medals. */
export const HOME_RECAP_POPULATED: IHomeRecentRecap = {
  id: 'recap-fixture',
  overline: 'KẾT QUẢ GẦN NHẤT',
  name: 'Giải Thử Nghiệm 2026',
  standings: [
    { rank: '1', team: 'Đoàn Thử Nghiệm Một', gold: 12, silver: 8, bronze: 5 },
    { rank: '2', team: HOME_LONG_TITLE, gold: 3, silver: 0, bronze: 0 },
    {
      rank: '3',
      team: 'CLB Chưa Có Huy Chương',
      gold: 0,
      silver: 0,
      bronze: 0,
    },
  ],
};

/** Recap whose standings are not published yet. */
export const HOME_RECAP_EMPTY: IHomeRecentRecap = {
  ...HOME_RECAP_POPULATED,
  id: 'recap-empty',
  standings: [],
};

/** Featured videos: VOD, live, and one with every optional field missing. */
export const HOME_VIDEOS_POPULATED: readonly IHomeVideoItem[] = [
  {
    id: 'hv-vod',
    title: 'Trận chung kết thử nghiệm',
    duration: '07:15',
    meta: '1 N lượt xem · hôm qua',
    image: IMAGE,
  },
  {
    id: 'hv-live',
    title: 'Trực tiếp: vòng loại thử nghiệm',
    isLive: true,
    meta: 'Đang phát',
    image: IMAGE,
  },
  { id: 'hv-bare', title: HOME_LONG_TITLE, image: IMAGE },
];

/** Featured videos section with nothing to show. */
export const HOME_VIDEOS_EMPTY: readonly IHomeVideoItem[] = [];

/** Athlete spotlight with a short career line. */
export const HOME_SPOTLIGHT: IHomeAthleteSpotlight = {
  id: 'spot-fixture',
  overline: 'VĐV NỔI BẬT',
  name: 'Vận Động Viên Thử',
  career: '3 năm · 10 trận · 1 HCV',
  belt: 'blue',
  degrees: 2,
  image: IMAGE,
};

/** Spotlight edge case: very long name and career, black belt with no degrees. */
export const HOME_SPOTLIGHT_LONG: IHomeAthleteSpotlight = {
  ...HOME_SPOTLIGHT,
  id: 'spot-long',
  name: 'Nguyễn Hoàng Thiên Bảo Trần Đức Anh Minh Khoa Thử Nghiệm',
  career: HOME_LONG_TITLE,
  belt: 'black',
  degrees: 0,
};

/** Products: discounted with tag, plain (no tag, no old price) and long name. */
export const HOME_PRODUCTS_POPULATED: readonly IHomeProductHighlight[] = [
  {
    id: 'p-sale',
    name: 'Gi thử nghiệm',
    sub: 'Pearl weave · Trắng',
    price: 2450000,
    oldPrice: 2890000,
    tag: '-15%',
    image: IMAGE,
  },
  { id: 'p-plain', name: 'Đai trắng', sub: 'Cotton', price: 0, image: IMAGE },
  {
    id: 'p-long',
    name: HOME_LONG_TITLE,
    sub: HOME_LONG_TITLE,
    price: 999999999,
    tag: 'MỚI',
    image: IMAGE,
  },
];

/** Products section with nothing to show. */
export const HOME_PRODUCTS_EMPTY: readonly IHomeProductHighlight[] = [];

/** News: full item, item without category/title (falls back to description), long text. */
export const HOME_NEWS_POPULATED: readonly IHomeNewsItem[] = [
  {
    id: 'n-full',
    category: 'KẾT QUẢ',
    title: 'Tin thử nghiệm đầy đủ',
    description: 'Mô tả tin thử nghiệm',
    date: '01/01/2026',
    image: IMAGE,
  },
  {
    id: 'n-bare',
    description: 'Chỉ có mô tả, không có tiêu đề hay chuyên mục',
    date: '02/01/2026',
    image: IMAGE,
  },
  {
    id: 'n-long',
    category: 'GIẢI ĐẤU',
    title: HOME_LONG_TITLE,
    description: HOME_LONG_TITLE,
    date: '31/12/2026',
    image: IMAGE,
  },
];

/** News section with nothing to show. */
export const HOME_NEWS_EMPTY: readonly IHomeNewsItem[] = [];
