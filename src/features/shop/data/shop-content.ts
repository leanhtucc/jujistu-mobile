import type {
  TOrderStatus,
  TProductTagVariant,
  TShopTag,
  TShopTagFilter,
} from '../types/shop.types';

/** Các chip lọc theo thứ tự hiển thị; server gắn tag sản phẩm HOT / POPULAR / NEW. */
export const SHOP_TAGS: readonly { key: TShopTagFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'HOT', label: 'Hot' },
  { key: 'POPULAR', label: 'Phổ biến' },
  { key: 'NEW', label: 'Mới' },
];

/** Nhãn hiển thị cho từng tag sản phẩm. */
export const TAG_LABELS: Record<TShopTag, string> = {
  HOT: 'Hot',
  POPULAR: 'Phổ biến',
  NEW: 'Mới',
};

/** Biến thể giao diện của AppTag tương ứng với từng tag sản phẩm. */
export const TAG_VARIANTS: Record<TShopTag, TProductTagVariant> = {
  HOT: 'accent',
  POPULAR: 'neutral',
  NEW: 'solid',
};

/** Giới hạn số lượng của server cho mỗi dòng giỏ hàng. */
export const MAX_LINE_QUANTITY = 99;

/** Nội dung trạng thái đơn hiển thị cho khách (api-commerce-user.md mục 7). */
export const ORDER_STATUS_LABELS: Record<TOrderStatus, string> = {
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
