import {
  semanticColors,
  semanticGradients,
  spacing,
  typography,
} from '@jujistu/shared/theme';

/**
 * Hằng số hình học của thanh Bottom Navigation.
 *
 * Nguồn Figma chuẩn: NwZDju5WlLK9Ltxd7nYLnt — component set 25063:61935
 * Frame gốc: 390 × 82. Thanh hiển thị (chưa tính safe area): 62px.
 *
 * Safe area: PARENT_OWNS_SAFE_AREA. Component chỉ vẽ phần thanh,
 * parent phải cung cấp inset phía dưới.
 */
export const BOTTOM_NAV_THEME = {
  backgroundColor: semanticColors.background.canvasDeep,
  topBorderColor: semanticColors.border.default,
  topBorderWidth: 1,
  /** Padding trên 8px theo hình học Figma (8 + slot 36 + nhãn 18 = thanh cao 62). */
  paddingTop: spacing[4],
  /** 0 — safe area không thuộc về component này. */
  paddingBottom: 0,
  /** Padding ngang 16px theo Figma. */
  paddingHorizontal: spacing[8],
  /** Khoảng cách 12px giữa các cột item theo Figma. */
  itemGap: spacing[6],
} as const;

/**
 * Slot icon cố định 36 × 36 mà mọi tab đều giữ, bất kể kích thước ảnh
 * active/inactive; tránh lệch layout khi đổi trạng thái.
 */
export const BOTTOM_NAV_ICON_SLOT = {
  width: 36,
  height: 36,
} as const;

/** Gradient nhãn tab active, từ trái sang phải; cùng màu với các control đang bật. */
export const BOTTOM_NAV_ACTIVE_LABEL_GRADIENT = {
  id: 'bottom-nav-active-label-gradient',
  x1: '0',
  x2: '1',
  y1: '0',
  y2: '0',
  colorLeft: semanticGradients.action.primary.start,
  colorRight: semanticGradients.action.primary.end,
} as const;

/** Màu nhãn tab inactive. */
export const BOTTOM_NAV_INACTIVE_LABEL_COLOR = semanticColors.text.tertiary;

/**
 * Kiểu chữ nhãn tab theo Figma: Barlow Regular 12/18, letterSpacing 0.
 * Lấy từ typography.body.sm vì khớp chính xác.
 */
export const BOTTOM_NAV_LABEL_STYLE = {
  ...typography.body.sm,
  textAlign: 'center' as const,
} as const;
