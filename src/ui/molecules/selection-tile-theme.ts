import {
  borderWidth,
  fontFamilies,
  fontSizes,
  fontWeights,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';

import type {
  TSelectionTileState,
  TSelectionTileTitleWeight,
} from './selection-tile.types';

/** Màu nền, viền, chữ và badge của ô chọn theo trạng thái. */
export interface ISelectionTileColors {
  background: string;
  border: string;
  titleText: string;
  helperText: string;
  badgeBackground: string;
  badgeText: string;
}

/** Kích thước, khoảng đệm và bo góc cố định của ô chọn. */
export const SELECTION_TILE_THEME = {
  minHeight: 64,
  borderRadius: radius.md,
  borderWidth: borderWidth.medium,
  paddingLeft: 20,
  paddingRight: spacing[6],
  paddingVertical: spacing[6],
  gap: spacing[6],
  leadingSize: 40,
} as const;

/**
 * Chọn màu hiển thị của SelectionTile theo trạng thái.
 *
 * LƯU Ý VỀ MAPPING TRẠNG THÁI:
 * Semantic token của JUJISTU hiện chỉ định nghĩa error (`semanticColors.border.error` / `text.error`),
 * chưa có token semantic được duyệt cho success hay warning.
 * Theo ràng buộc Phase 8:
 * - 'error': dùng đúng token error của JUJISTU.
 * - 'focus' | 'selected': dùng token accent của JUJISTU (`border.accent`, `surfaceSubtle`).
 * - 'success' và 'warning': cấu trúc state vẫn được hỗ trợ; tạm dùng style trung tính rõ ràng
 *   cho tới khi token được duyệt, thay vì dùng nhầm màu accent của thương hiệu.
 * - 'disabled': dùng `surface`, `border.default`, `text.tertiary`, `opacity.disabled`.
 * - 'default': dùng `surface`, `border.strong`, `text.primary`.
 */
export function resolveSelectionTileColors(
  state: TSelectionTileState,
): ISelectionTileColors {
  switch (state) {
    case 'focus':
    case 'selected':
      return {
        background: semanticColors.background.surfaceSubtle,
        border: semanticColors.border.accent,
        titleText: semanticColors.text.primary,
        helperText: semanticColors.text.accent,
        badgeBackground: semanticColors.background.surfaceElevated,
        badgeText: semanticColors.text.accent,
      };
    case 'error':
      return {
        background: semanticColors.background.surface,
        border: semanticColors.border.error,
        titleText: semanticColors.text.error,
        helperText: semanticColors.text.error,
        badgeBackground: semanticColors.background.surfaceElevated,
        badgeText: semanticColors.text.error,
      };
    case 'success':
    case 'warning':
      // Chưa có mapping màu cho trạng thái này: dùng style trung tính rõ ràng
      return {
        background: semanticColors.background.surface,
        border: semanticColors.border.strong,
        titleText: semanticColors.text.primary,
        helperText: semanticColors.text.tertiary,
        badgeBackground: semanticColors.background.surfaceElevated,
        badgeText: semanticColors.text.accent,
      };
    case 'disabled':
      return {
        background: semanticColors.background.surface,
        border: semanticColors.border.default,
        titleText: semanticColors.text.tertiary,
        helperText: semanticColors.text.tertiary,
        badgeBackground: semanticColors.background.surface,
        badgeText: semanticColors.text.tertiary,
      };
    case 'default':
    default:
      return {
        background: semanticColors.background.surface,
        border: semanticColors.border.strong,
        titleText: semanticColors.text.primary,
        helperText: semanticColors.text.tertiary,
        badgeBackground: semanticColors.background.surfaceElevated,
        badgeText: semanticColors.text.accent,
      };
  }
}

/** Chọn font family, size và weight của tiêu đề ô chọn theo độ đậm. */
export function resolveSelectionTileTitleStyle(
  weight: TSelectionTileTitleWeight,
) {
  return {
    fontFamily:
      weight === 'semibold'
        ? fontFamilies.primary.semiBold
        : fontFamilies.primary.medium,
    fontSize: fontSizes[14],
    fontWeight:
      weight === 'semibold' ? fontWeights.semiBold : fontWeights.medium,
    lineHeight: 20,
  };
}

/** Xác định trạng thái hiệu lực: disabled thắng mọi thứ, sau đó đến `state` tường minh, rồi `checked`/`selected`. */
export function resolveSelectionTileEffectiveState({
  state,
  checked,
  selected,
  disabled,
}: {
  state?: TSelectionTileState;
  checked?: boolean;
  selected?: boolean;
  disabled?: boolean;
}): TSelectionTileState {
  if (disabled || state === 'disabled') {
    return 'disabled';
  }
  if (state && state !== 'default') {
    return state;
  }
  if (checked || selected) {
    return 'selected';
  }
  return 'default';
}
