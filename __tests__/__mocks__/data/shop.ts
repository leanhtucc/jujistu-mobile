/**
 * Shop test fixtures.
 * Flow: tests -> these fixtures -> real shop selectors, hook, product/drop cards,
 * cart sheet and ShopScreen (see `fixturesMissionsShop.test.tsx`).
 * Covers products across categories, sold-out, discounted, minimal and long-named
 * products, drop variants, carts (empty, one, many, limit, over limit) and the
 * totals around the free-shipping threshold. All data is fake and deterministic.
 * Not here: assertions, and anything under `src/`. The shop types have no stock or
 * drop-state fields, so "sold out" and drop phases are modelled with `tag`.
 */
import type {
  CartLine,
  CartLineModel,
  Product,
} from '@jujistu/features/shop/types/shop.types';

/** Discounted gi: has `oldPrice` and an accent tag. */
export const PRODUCT_DISCOUNTED: Product = {
  id: 'fx-gi-sale',
  category: 'Gi',
  name: 'Fixture discounted gi',
  subtitle: 'Fixture subtitle',
  price: 1_500_000,
  oldPrice: 2_000_000,
  tag: '-25%',
  tagVariant: 'accent',
  sizes: ['A1', 'A2', 'A3'],
  imageLabel: 'FX GI',
};

/** Edge: `oldPrice` equal to `price`, so no real discount. */
export const PRODUCT_NO_REAL_DISCOUNT: Product = {
  id: 'fx-rash-flat',
  category: 'Rashguard',
  name: 'Fixture flat price rashguard',
  subtitle: 'Fixture subtitle',
  price: 400_000,
  oldPrice: 400_000,
  sizes: ['S', 'M', 'L'],
  imageLabel: 'FX RASH',
};

/** Sold out: the types carry no stock field, so the tag says it. */
export const PRODUCT_SOLD_OUT: Product = {
  id: 'fx-belt-sold-out',
  category: 'Đai',
  name: 'Fixture sold out belt',
  subtitle: 'Fixture subtitle',
  price: 300_000,
  tag: 'Hết hàng',
  tagVariant: 'neutral',
  sizes: ['A1', 'A2'],
  imageLabel: 'FX BELT',
};

/** Single-size accessory with no optional fields and an empty image caption. */
export const PRODUCT_MINIMAL: Product = {
  id: 'fx-acc-min',
  category: 'Phụ kiện',
  name: 'Fixture minimal accessory',
  subtitle: '',
  price: 100_000,
  sizes: ['Một cỡ'],
  imageLabel: '',
};

/** Edge: a name and subtitle that wrap across many lines. */
export const PRODUCT_LONG_NAME: Product = {
  id: 'fx-acc-long',
  category: 'Phụ kiện',
  name: 'Fixture accessory with an extremely long product name that must wrap over many lines in the grid card and the cart',
  subtitle:
    'A subtitle that is also far too long for one line and keeps going for a while',
  price: 99_000,
  sizes: ['Một cỡ'],
  imageLabel: 'FX LONG',
};

/** Edge: a free product (price 0). */
export const PRODUCT_FREE: Product = {
  id: 'fx-free',
  category: 'Phụ kiện',
  name: 'Fixture free sticker',
  subtitle: 'Fixture subtitle',
  price: 0,
  sizes: ['Một cỡ'],
  imageLabel: 'FX FREE',
};

/** Edge: priced one dong below the free-shipping threshold. */
export const PRODUCT_JUST_BELOW_FREE_SHIPPING: Product = {
  id: 'fx-acc-999',
  category: 'Phụ kiện',
  name: 'Fixture 999.999 accessory',
  subtitle: 'Fixture subtitle',
  price: 999_999,
  sizes: ['Một cỡ'],
  imageLabel: 'FX 999',
};

/** Ticket product: opens the ticket flow instead of the product sheet. */
export const PRODUCT_TICKET: Product = {
  id: 'fx-ticket',
  category: 'Vé',
  name: 'Fixture ticket',
  subtitle: 'Fixture subtitle',
  price: 200_000,
  sizes: ['1 vé'],
  imageLabel: 'FX VÉ',
};

/** Edge: a price large enough for two thousands separators plus a long tag. */
export const PRODUCT_EXPENSIVE: Product = {
  id: 'fx-gi-expensive',
  category: 'Gi',
  name: 'Fixture premium gi',
  subtitle: 'Fixture subtitle',
  price: 12_345_678,
  tag: 'Giới hạn 10 chiếc',
  tagVariant: 'solid',
  sizes: ['A2'],
  imageLabel: 'FX PREMIUM',
};

/** Drop that has not opened yet. */
export const DROP_UPCOMING: Product = {
  ...PRODUCT_DISCOUNTED,
  id: 'fx-drop-upcoming',
  tag: 'Sắp mở bán',
  tagVariant: 'neutral',
};

/** Drop that is on sale now. */
export const DROP_LIVE: Product = {
  ...PRODUCT_DISCOUNTED,
  id: 'fx-drop-live',
  tag: 'Đang mở bán',
  tagVariant: 'accent',
};

/** Drop that has ended and is sold out; no `oldPrice` so no strike-through. */
export const DROP_ENDED: Product = {
  ...PRODUCT_SOLD_OUT,
  id: 'fx-drop-ended',
  category: 'Gi',
  oldPrice: undefined,
  tag: 'Đã kết thúc',
};

/** Catalogue with one or more products for each category. */
export const SHOP_CATALOGUE: readonly Product[] = [
  PRODUCT_DISCOUNTED,
  PRODUCT_NO_REAL_DISCOUNT,
  PRODUCT_SOLD_OUT,
  PRODUCT_MINIMAL,
  PRODUCT_LONG_NAME,
  PRODUCT_FREE,
  PRODUCT_TICKET,
  PRODUCT_EXPENSIVE,
  PRODUCT_JUST_BELOW_FREE_SHIPPING,
];

/** Edge: an empty catalogue. */
export const SHOP_EMPTY_CATALOGUE: readonly Product[] = [];

/** Edge: a catalogue with a single product (odd item count in the two-column grid). */
export const SHOP_SINGLE_CATALOGUE: readonly Product[] = [PRODUCT_DISCOUNTED];

/** The product line limit enforced by the real shop (`MAX_LINE_QUANTITY`). */
export const FIXTURE_MAX_LINE_QUANTITY = 9;

/** Empty cart. */
export const CART_EMPTY: readonly CartLine[] = [];

/** One line, one unit. */
export const CART_ONE_ITEM: readonly CartLine[] = [
  { productId: PRODUCT_DISCOUNTED.id, size: 'A2', quantity: 1 },
];

/** Several lines, including the same product in two sizes. */
export const CART_MANY: readonly CartLine[] = [
  { productId: PRODUCT_DISCOUNTED.id, size: 'A2', quantity: 1 },
  { productId: PRODUCT_DISCOUNTED.id, size: 'A3', quantity: 2 },
  { productId: PRODUCT_NO_REAL_DISCOUNT.id, size: 'M', quantity: 3 },
  { productId: PRODUCT_MINIMAL.id, size: 'Một cỡ', quantity: 1 },
];

/** A line already at the quantity limit. */
export const CART_AT_LIMIT: readonly CartLine[] = [
  {
    productId: PRODUCT_MINIMAL.id,
    size: 'Một cỡ',
    quantity: FIXTURE_MAX_LINE_QUANTITY,
  },
];

/** Edge: a line seeded above the limit (e.g. stale persisted cart). */
export const CART_OVER_LIMIT: readonly CartLine[] = [
  {
    productId: PRODUCT_MINIMAL.id,
    size: 'Một cỡ',
    quantity: FIXTURE_MAX_LINE_QUANTITY + 3,
  },
];

/** Edge: a line that points at a product the catalogue does not have. */
export const CART_ORPHAN_LINE: readonly CartLine[] = [
  { productId: 'fx-missing', size: 'M', quantity: 2 },
  { productId: PRODUCT_MINIMAL.id, size: 'Một cỡ', quantity: 1 },
];

/** Subtotal exactly 1.000.000: shipping is free from this amount. */
export const CART_FREE_SHIPPING_EXACT: readonly CartLine[] = [
  { productId: PRODUCT_NO_REAL_DISCOUNT.id, size: 'M', quantity: 2 },
  { productId: PRODUCT_MINIMAL.id, size: 'Một cỡ', quantity: 2 },
];

/** Subtotal 999.999: one dong below the free-shipping threshold. */
export const CART_JUST_BELOW_FREE_SHIPPING: readonly CartLine[] = [
  {
    productId: PRODUCT_JUST_BELOW_FREE_SHIPPING.id,
    size: 'Một cỡ',
    quantity: 1,
  },
];

/**
 * Expected totals for the carts above, against `SHOP_CATALOGUE`, assuming the real
 * thresholds (free shipping from 1.000.000, fee 30.000). Discounted lines are
 * charged at `price`, never `oldPrice`.
 */
export const CART_EXPECTED_TOTALS = {
  empty: { subtotal: 0, shipping: 0, total: 0 },
  oneItem: { subtotal: 1_500_000, shipping: 0, total: 1_500_000 },
  many: { subtotal: 5_800_000, shipping: 0, total: 5_800_000 },
  atLimit: { subtotal: 900_000, shipping: 30_000, total: 930_000 },
  freeShippingExact: { subtotal: 1_000_000, shipping: 0, total: 1_000_000 },
  justBelow: { subtotal: 999_999, shipping: 30_000, total: 1_029_999 },
} as const;

/** Resolves cart lines against a catalogue, like `buildCartLines`, for selector-only tests. */
export function toCartLineModels(
  lines: readonly CartLine[],
  catalogue: readonly Product[],
): readonly CartLineModel[] {
  return lines.flatMap(line => {
    const product = catalogue.find(item => item.id === line.productId);
    return product
      ? [{ ...line, product, lineTotal: product.price * line.quantity }]
      : [];
  });
}
