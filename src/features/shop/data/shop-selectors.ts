import type { Product, ShopTagFilter } from '../types/shop.types';

/** `2.450.000₫` */
export function formatVnd(value: number): string {
  return `${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₫`;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

export function filterProducts(
  products: readonly Product[],
  tag: ShopTagFilter,
  query: string,
): readonly Product[] {
  const needle = normalize(query);

  return products.filter(
    product =>
      (tag === 'ALL' || product.tag === tag) &&
      (needle === '' ||
        normalize(`${product.name} ${product.subtitle}`).includes(needle)),
  );
}

/** First variant that can still be bought, so the sheet never opens on a sold-out size. */
export function defaultVariantId(product: Product): number | null {
  return (
    (product.variants.find(v => v.inStock) ?? product.variants[0])?.id ?? null
  );
}

/** Splits a list into rows of `size` items for the product grid. */
export function chunk<T>(items: readonly T[], size: number): readonly T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
}

/** `08/12/2026 19:11` in the device's local time. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(
    date.getMonth() + 1,
  )}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
