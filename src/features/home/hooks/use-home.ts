/**
 * Hook dữ liệu của Trang chủ: nội dung tổng hợp, banner và sản phẩm, mỗi phần một query
 * để một API lỗi không làm mất các phần còn lại.
 */
import { useQuery } from '@tanstack/react-query';

import {
  HOME_FALLBACK_SLIDES,
  type IHomeFeed,
  type IHomeHeroSlide,
  type IHomeProductHighlight,
} from '../data/home-content';
import {
  getHomeFeedApi,
  listHomeBannersApi,
  listHomeProductsApi,
} from '../services/home-service';

// Query key của Trang chủ
export const homeKeys = {
  feed: ['home', 'feed'] as const,
  banners: ['home', 'banners'] as const,
  products: ['home', 'products'] as const,
};

export interface IUseHomeResult {
  /** `undefined` khi đang tải hoặc lỗi. */
  readonly feed: IHomeFeed | undefined;
  readonly slides: readonly IHomeHeroSlide[];
  readonly products: readonly IHomeProductHighlight[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
}

/** Dữ liệu Trang chủ; chưa có banner từ server thì `slides` là slide dự phòng có ảnh cục bộ. */
export function useHome(): IUseHomeResult {
  const feed = useQuery({
    queryKey: homeKeys.feed,
    queryFn: ({ signal }) => getHomeFeedApi(signal),
  });
  const banners = useQuery({
    queryKey: homeKeys.banners,
    queryFn: ({ signal }) => listHomeBannersApi(signal),
  });
  const products = useQuery({
    queryKey: homeKeys.products,
    queryFn: ({ signal }) => listHomeProductsApi(signal),
  });

  return {
    feed: feed.data,
    slides: banners.data?.length ? banners.data : HOME_FALLBACK_SLIDES,
    products: products.data ?? [],
    isLoading: feed.isLoading,
    isError: feed.isError,
    retry: () => {
      feed.refetch();
      banners.refetch();
      products.refetch();
    },
  };
}
