import type { IProduct, TShopTagFilter } from '../types/shop.types';

/** `2.450.000₫` */
export function formatVnd(value: number): string {
  return `${Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₫`;
}

/** Bỏ dấu tiếng Việt, đổi đ thành d, hạ chữ thường để tìm kiếm không phân biệt dấu. */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

/** Lọc sản phẩm theo tag và từ khoá (khớp tên hoặc mô tả ngắn, không phân biệt dấu). */
export function filterProducts(
  products: readonly IProduct[],
  tag: TShopTagFilter,
  query: string,
): readonly IProduct[] {
  const needle = normalize(query);

  return products.filter(
    product =>
      (tag === 'ALL' || product.tag === tag) &&
      (needle === '' ||
        normalize(`${product.name} ${product.subtitle}`).includes(needle)),
  );
}

/** Biến thể đầu tiên còn mua được, để sheet không mở ra trên lựa chọn đã hết hàng. */
export function defaultVariantId(product: IProduct): number | null {
  return (
    (product.variants.find(v => v.inStock) ?? product.variants[0])?.id ?? null
  );
}

/** Chia danh sách thành các hàng `size` phần tử cho lưới sản phẩm. */
export function chunk<T>(items: readonly T[], size: number): readonly T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
}

/** Định dạng `08/12/2026 19:11` theo giờ địa phương của thiết bị. */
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
