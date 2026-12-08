import type {
  ProductTagVariant,
  ShopTag,
  ShopTagFilter,
} from '../types/shop.types';

/** Filter chips, in display order. The server tags products HOT / POPULAR / NEW. */
export const SHOP_TAGS: readonly { key: ShopTagFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'HOT', label: 'Hot' },
  { key: 'POPULAR', label: 'Phổ biến' },
  { key: 'NEW', label: 'Mới' },
];

export const TAG_LABELS: Record<ShopTag, string> = {
  HOT: 'Hot',
  POPULAR: 'Phổ biến',
  NEW: 'Mới',
};

export const TAG_VARIANTS: Record<ShopTag, ProductTagVariant> = {
  HOT: 'accent',
  POPULAR: 'neutral',
  NEW: 'solid',
};

/** Server limit per cart line. */
export const MAX_LINE_QUANTITY = 99;
