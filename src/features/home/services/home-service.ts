/**
 * Service của feature home: gộp dữ liệu công khai cho Trang chủ (không cần đăng nhập).
 * Luồng: useHome -> service này -> apiRequest. Đổi snake_case của API sang kiểu trong `home-content`;
 * phần nào server trả null hoặc sai định dạng thì section tương ứng bị ẩn.
 */
import {
  apiRequest,
  COMMERCE_API_PATHS,
  HOME_API_PATHS,
} from '@jujistu/shared/services/api';
import { formatDate } from '@jujistu/shared/utils/format-date';
import { remoteImage } from '@jujistu/shared/utils/remote-image';

import type {
  IHomeFeed,
  IHomeHeroSlide,
  IHomeProductHighlight,
  THomeSlideLink,
} from '../data/home-content';

type TWire = Record<string, unknown>;

const FALLBACK_IMAGE = require('../../../../assets/image/events/cup_hanoi_arena.jpg');

const PRODUCT_IMAGE = require('../../../../assets/image/banners/hero_shop_gi.jpg');

const NEWS_CATEGORIES: Record<string, string> = {
  SCHEDULE: 'LỊCH THI ĐẤU',
  RESULT: 'KẾT QUẢ',
  RULE: 'LUẬT THI ĐẤU',
};

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

const count = (value: unknown): number =>
  typeof value === 'number' ? value : 0;

const record = (value: unknown): TWire | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as TWire)
    : null;

const records = (value: unknown): readonly TWire[] =>
  Array.isArray(value)
    ? value.map(record).filter((item): item is TWire => item !== null)
    : [];

const optionalId = (value: unknown): string | undefined =>
  value === null || value === undefined ? undefined : String(value);

const image = (value: unknown) =>
  text(value) ? remoteImage(text(value)) : FALLBACK_IMAGE;

/** Đổi `GET /public/home` thành nội dung Trang chủ. */
export function parseHomeFeed(value: unknown): IHomeFeed {
  const data = record(value);
  if (!data) {
    throw new Error('Malformed home feed: expected an object.');
  }
  const event = record(data.upcoming_event);
  const recap = record(data.recent_recap);
  const athlete = record(data.athlete_spotlight);

  return {
    upcoming: event && {
      id: String(event.id),
      overline: event.status === 'LIVE' ? 'ĐANG DIỄN RA' : 'GIẢI TIẾP THEO',
      name: text(event.name),
      venue: [
        text(event.location_name),
        text(event.location_address),
        formatDate(text(event.start_time)),
      ]
        .filter(Boolean)
        .join(' · '),
      startsAt: Date.parse(text(event.start_time)) || 0,
      banner: image(event.poster_url),
    },
    recap: recap && {
      id: String(recap.event_id),
      overline: `VỪA KẾT THÚC · ${formatDate(text(recap.start_time))}`,
      name: text(recap.name),
      standings: records(recap.standings).map(row => ({
        rank: String(row.rank),
        team: text(row.name),
        gold: count(row.gold),
        silver: count(row.silver),
        bronze: count(row.bronze),
      })),
    },
    spotlight: athlete && {
      id: String(athlete.id),
      overline: 'HÀNH TRÌNH VĐV',
      name: text(athlete.full_name),
      career: [
        athlete.first_year ? `Từ ${athlete.first_year}` : '',
        `${count(athlete.finished_matches)} trận`,
        `${count(athlete.gold_medals)} HCV`,
      ]
        .filter(Boolean)
        .join(' · '),
      image: text(athlete.avatar_url)
        ? remoteImage(text(athlete.avatar_url))
        : undefined,
    },
    videos: records(data.featured_videos).map(video => ({
      id: String(video.id),
      title: text(video.title),
      meta: `${count(video.view_count)} lượt xem`,
      image: image(video.thumbnail_url),
    })),
    news: records(data.news).map(item => ({
      id: String(item.id),
      category: NEWS_CATEGORIES[text(item.type)] ?? 'TIN TỨC',
      title: text(item.title),
      date: formatDate(text(item.created_at)),
      image: image(item.image_url),
      athleteId: optionalId(item.athlete_id),
      tournamentId: optionalId(item.event_id),
      isResult: item.type === 'RESULT',
    })),
  };
}

/** Đổi link của banner (`https://...`, `/giai/:id`, `/vdv/:id`, `/cua-hang`, `/video`) thành đích trong app. */
function parseSlideLink(value: unknown): THomeSlideLink | undefined {
  const link = text(value);
  if (link.startsWith('https://')) {
    return { type: 'url', url: link };
  }
  const [, route, id] =
    /^\/(giai|vdv|cua-hang|video)(?:\/(\d+))?$/.exec(link) ?? [];
  if (route === 'giai' || route === 'vdv') {
    return id
      ? { type: route === 'giai' ? 'tournament' : 'athlete', id }
      : undefined;
  }
  return route ? { type: route === 'cua-hang' ? 'shop' : 'videos' } : undefined;
}

/** Đổi `GET /public/banners` thành slide hero; banner không có ảnh bị bỏ qua. */
export function parseBanners(value: unknown): readonly IHomeHeroSlide[] {
  return records(value)
    .filter(banner => text(banner.image_url))
    .map(banner => ({
      id: String(banner.id),
      title: text(banner.title),
      image: remoteImage(text(banner.image_url)),
      link: parseSlideLink(banner.link_url),
    }));
}

/** Đổi một trang `GET` sản phẩm thành hàng "Từ Shop"; giá niêm yết chỉ giữ khi cao hơn giá bán. */
export function parseHomeProducts(
  value: unknown,
): readonly IHomeProductHighlight[] {
  return records(record(value)?.items).map(product => {
    const price = count(product.default_price);
    const listPrice = count(product.display_price);
    return {
      id: String(product.id),
      name: text(product.name),
      price,
      originalPrice: listPrice > price ? listPrice : undefined,
      tag: text(product.tag) || undefined,
      image: text(product.image_url)
        ? remoteImage(text(product.image_url))
        : PRODUCT_IMAGE,
    };
  });
}

/** Nội dung tổng hợp của Trang chủ. */
export async function getHomeFeedApi(signal?: AbortSignal): Promise<IHomeFeed> {
  return parseHomeFeed(
    await apiRequest<unknown>(HOME_API_PATHS.feed, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

/** Banner đang hiện, theo thứ tự ban tổ chức sắp. */
export async function listHomeBannersApi(
  signal?: AbortSignal,
): Promise<readonly IHomeHeroSlide[]> {
  return parseBanners(
    await apiRequest<unknown>(HOME_API_PATHS.banners, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

/** Vài sản phẩm đầu của shop cho hàng "Từ Shop". */
export async function listHomeProductsApi(
  signal?: AbortSignal,
): Promise<readonly IHomeProductHighlight[]> {
  return parseHomeProducts(
    await apiRequest<unknown>(`${COMMERCE_API_PATHS.products}?limit=6`, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}
