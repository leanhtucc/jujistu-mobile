import {
  fontFamilies,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';

import type { TTabAppearance, TTabSize, TTabVariant } from './tab.types';

/** Kích thước, khoảng đệm, cỡ chữ và bo góc của tab theo size. */
export interface ITabSizeRecipe {
  minHeight: number;
  minWidth: number;
  paddingHorizontal: number;
  paddingVertical: number;
  gap: number;
  iconSize: number;
  fontSize: number;
  lineHeight: number;
  borderRadius: number;
}

/** Màu nền, viền và nội dung của tab theo trạng thái. */
export interface ITabColors {
  backgroundColor: string;
  borderColor?: string;
  borderWidth?: number;
  contentColor: string;
}

/** Recipe kích thước của tab; số trong comment cuối dòng là giá trị px của token spacing. */
export const tabSizeRecipes: Record<TTabSize, ITabSizeRecipe> = {
  sm: {
    minHeight: 40,
    minWidth: 40,
    paddingHorizontal: spacing[6], // 12
    paddingVertical: spacing[4], // 8
    gap: spacing[3], // 6
    iconSize: 16,
    fontSize: 12,
    lineHeight: 16,
    borderRadius: radius.md, // 8
  },
  md: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: spacing[8], // 16
    paddingVertical: spacing[5], // 10
    gap: spacing[4], // 8
    iconSize: 20,
    fontSize: 14,
    lineHeight: 20,
    borderRadius: radius.md, // 8
  },
  lg: {
    minHeight: 56,
    minWidth: 56,
    paddingHorizontal: 20,
    paddingVertical: spacing[6], // 12
    gap: spacing[5], // 10
    iconSize: 24,
    fontSize: 16,
    lineHeight: 24,
    borderRadius: radius.md, // 8
  },
};

/** Chọn màu của tab theo disabled, selected, variant và appearance. */
export function resolveTabColors({
  selected,
  disabled,
  appearance = 'filled',
  variant = 'primary',
}: {
  selected?: boolean;
  disabled?: boolean;
  appearance?: TTabAppearance;
  variant?: TTabVariant;
}): ITabColors {
  if (disabled) {
    return {
      backgroundColor: semanticColors.background.surface,
      borderColor: semanticColors.border.default,
      borderWidth: 1,
      contentColor: semanticColors.text.tertiary,
    };
  }

  if (selected) {
    if (variant === 'primary') {
      if (appearance === 'soft') {
        return {
          backgroundColor: semanticColors.background.surfaceSubtle,
          borderColor: semanticColors.border.accent,
          borderWidth: 1,
          contentColor: semanticColors.text.accent,
        };
      }
      return {
        backgroundColor: semanticColors.action.primary,
        contentColor: semanticColors.text.primary,
      };
    }

    // Biến thể neutral
    if (appearance === 'soft') {
      return {
        backgroundColor: semanticColors.background.surfaceSubtle,
        borderColor: semanticColors.border.strong,
        borderWidth: 1,
        contentColor: semanticColors.text.primary,
      };
    }
    return {
      backgroundColor: semanticColors.background.surfaceElevated,
      contentColor: semanticColors.text.primary,
    };
  }

  // Tab chưa được chọn
  if (appearance === 'soft') {
    return {
      backgroundColor: 'transparent',
      borderColor: semanticColors.border.subtle,
      borderWidth: 1,
      contentColor: semanticColors.text.secondary,
    };
  }

  return {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderWidth: 1,
    contentColor: semanticColors.text.secondary,
  };
}

/** Font family dùng cho nhãn tab. */
export const tabFontFamily = fontFamilies.primary.medium;
