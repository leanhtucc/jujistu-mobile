import type {
  OrderStatus,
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

/** Customer-facing order status copy (api-commerce-user.md section 7). */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAID: 'Đã thanh toán, chờ duyệt',
  APPROVED: 'Đã duyệt, đang chuẩn bị',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  REFUND_PENDING: 'Đã hủy, chờ hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
};
