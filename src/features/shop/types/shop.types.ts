/** Tag sản phẩm do server gắn. */
export type TShopTag = 'HOT' | 'POPULAR' | 'NEW';

export type TShopTagFilter = 'ALL' | TShopTag;

export type TProductTagVariant = 'accent' | 'solid' | 'neutral';

export interface IProductVariant {
  readonly id: number;
  readonly name: string;
  readonly price: number;
  readonly stock: number;
  readonly inStock: boolean;
}

export interface IProduct {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  /** Giá bán hiện trên thẻ; mỗi biến thể có giá riêng. */
  readonly price: number;
  /** Giá gạch ngang; chỉ có khi cao hơn `price`. */
  readonly oldPrice?: number;
  readonly tag?: TShopTag;
  /** Nhãn nhóm của các biến thể, ví dụ "Size". */
  readonly optionLabel: string;
  readonly variants: readonly IProductVariant[];
  readonly imageUrl: string | null;
}

/** Một dòng giỏ hàng như server trả về; dòng `available: false` không tính tiền. */
export interface ICartLine {
  readonly variantId: number;
  readonly productName: string;
  readonly variantName: string;
  readonly imageUrl: string | null;
  readonly price: number;
  readonly stock: number;
  readonly quantity: number;
  readonly lineTotal: number;
  readonly available: boolean;
}

export interface ICart {
  readonly lines: readonly ICartLine[];
  readonly itemsTotal: number;
  readonly shippingFee: number;
  readonly total: number;
}

export type TOrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'APPROVED'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export interface IOrderItem {
  readonly variantId: number;
  readonly productName: string;
  readonly variantName: string;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
}

export interface IOrder {
  readonly code: string;
  readonly status: TOrderStatus;
  readonly items: readonly IOrderItem[];
  readonly itemsTotal: number;
  readonly shippingFee: number;
  readonly total: number;
  readonly delivery: IDeliveryInfo;
  /** Mã vận đơn khi đang SHIPPING. */
  readonly shippingNote: string | null;
  /** Thời điểm đặt đơn (ISO). */
  readonly createdAt: string;
  /** Thời điểm đơn chưa trả bị huỷ (ISO; 15 phút sau khi đặt). */
  readonly expiresAt: string;
  readonly cancelReason: string | null;
}

export interface IDeliveryInfo {
  readonly fullName: string;
  readonly phone: string;
  readonly address: string;
  readonly note?: string;
}
