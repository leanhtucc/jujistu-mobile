import {
  borderWidth,
  fontFamilies,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';

import type {
  TAnswerOptionSize,
  TAnswerOptionState,
} from './answer-option.types';

/** Kích thước, font, khoảng đệm và bo góc của ô đáp án theo size. */
export interface IAnswerOptionSizeRecipe {
  minHeight: number;
  fontSize: number;
  lineHeight: number;
  fontFamily: string;
  iconSize: number;
  paddingHorizontal: number;
  paddingTop: number;
  paddingBottom: number;
  gap: number;
  borderRadius: number;
  borderWidth: number;
}

/** Màu nền, viền và nội dung của ô đáp án theo trạng thái. */
export interface IAnswerOptionColors {
  backgroundColor: string;
  borderColor: string;
  contentColor: string;
}

/** Recipe kích thước của ô đáp án, `medium` và `large`. */
export const answerOptionSizeRecipes: Record<
  TAnswerOptionSize,
  IAnswerOptionSizeRecipe
> = {
  medium: {
    minHeight: 44,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fontFamilies.primary.medium,
    iconSize: 20,
    paddingHorizontal: 20,
    paddingTop: spacing[6],
    paddingBottom: spacing[6],
    gap: spacing[2],
    borderRadius: radius.md,
    borderWidth: borderWidth.medium,
  },
  large: {
    minHeight: 56,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fontFamilies.primary.medium,
    iconSize: 20,
    paddingHorizontal: 20,
    paddingTop: spacing[8],
    paddingBottom: spacing[8],
    gap: spacing[2],
    borderRadius: radius.md,
    borderWidth: borderWidth.medium,
  },
};

/**
 * Chọn màu hiển thị của AnswerOption theo trạng thái.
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
export function resolveAnswerOptionColors(
  state: TAnswerOptionState,
): IAnswerOptionColors {
  switch (state) {
    case 'focus':
    case 'selected':
      return {
        backgroundColor: semanticColors.background.surfaceSubtle,
        borderColor: semanticColors.border.accent,
        contentColor: semanticColors.text.accent,
      };
    case 'error':
      return {
        backgroundColor: semanticColors.background.surface,
        borderColor: semanticColors.border.error,
        contentColor: semanticColors.text.error,
      };
    case 'success':
    case 'warning':
      // Chưa có mapping màu cho trạng thái này: dùng style trung tính rõ ràng
      return {
        backgroundColor: semanticColors.background.surface,
        borderColor: semanticColors.border.strong,
        contentColor: semanticColors.text.primary,
      };
    case 'disabled':
      return {
        backgroundColor: semanticColors.background.surface,
        borderColor: semanticColors.border.default,
        contentColor: semanticColors.text.tertiary,
      };
    case 'default':
    default:
      return {
        backgroundColor: semanticColors.background.surface,
        borderColor: semanticColors.border.strong,
        contentColor: semanticColors.text.primary,
      };
  }
}

/** Xác định trạng thái hiệu lực: disabled thắng mọi thứ, sau đó đến `state` tường minh, rồi `selected`. */
export function resolveAnswerOptionEffectiveState({
  state,
  selected,
  disabled,
}: {
  state?: TAnswerOptionState;
  selected?: boolean;
  disabled?: boolean;
}): TAnswerOptionState {
  if (disabled || state === 'disabled') {
    return 'disabled';
  }
  if (state && state !== 'default') {
    return state;
  }
  if (selected) {
    return 'selected';
  }
  return 'default';
}
