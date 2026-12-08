export type ShopTag = 'HOT' | 'POPULAR' | 'NEW';

export type ShopTagFilter = 'ALL' | ShopTag;

export type ProductTagVariant = 'accent' | 'solid' | 'neutral';

export interface ProductVariant {
  readonly id: number;
  readonly name: string;
  readonly price: number;
  readonly stock: number;
  readonly inStock: boolean;
}

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  /** Selling price shown on the card; each variant carries its own price. */
  readonly price: number;
  /** Struck-through price; only set when it is above `price`. */
  readonly oldPrice?: number;
  readonly tag?: ShopTag;
  /** Group label of the variants, e.g. "Size". */
  readonly optionLabel: string;
  readonly variants: readonly ProductVariant[];
  readonly imageUrl: string | null;
}

/** One cart line as the server returns it; `available: false` lines cost nothing. */
export interface CartLine {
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

export interface Cart {
  readonly lines: readonly CartLine[];
  readonly itemsTotal: number;
  readonly shippingFee: number;
  readonly total: number;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'APPROVED'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export interface OrderItem {
  readonly variantId: number;
  readonly productName: string;
  readonly variantName: string;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
}

export interface Order {
  readonly code: string;
  readonly status: OrderStatus;
  readonly items: readonly OrderItem[];
  readonly itemsTotal: number;
  readonly shippingFee: number;
  readonly total: number;
  readonly delivery: DeliveryInfo;
  /** Tracking code while SHIPPING. */
  readonly shippingNote: string | null;
  /** ISO time the order was placed. */
  readonly createdAt: string;
  /** ISO time the unpaid order is cancelled (15 minutes after ordering). */
  readonly expiresAt: string;
  readonly cancelReason: string | null;
}

export interface DeliveryInfo {
  readonly fullName: string;
  readonly phone: string;
  readonly address: string;
  readonly note?: string;
}
