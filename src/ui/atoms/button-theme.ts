import {
  borderWidth,
  opacity,
  primitiveColors,
  radius,
  semanticColors,
  semanticGradients,
  spacing,
} from '@jujistu/shared/theme';

import type {
  TButtonAppearance,
  TButtonSize,
  TButtonVariant,
} from './button.types';

// Màu nền riêng của từng variant khi không dùng gradient
const buttonComponentTokens = {
  primary: {
    background: primitiveColors.red[500],
  },
  secondaryDark: {
    background: primitiveColors.neutral[700],
  },
  secondaryLight: {
    background: primitiveColors.neutral[0],
  },
} as const;

/** Style hiển thị của nút (màu nền, viền, gradient, độ mờ) theo trạng thái. */
export interface IAppButtonVisualRecipe {
  backgroundColor?: string;
  foregroundColor: string;
  gradient?: {
    left: string;
    right: string;
  };
  borderColor?: string;
  borderWidth?: number;
  opacity: number;
}

/** Kích thước, khoảng đệm và bo góc của nút theo size. */
export interface IAppButtonSizeRecipe {
  height: number;
  paddingHorizontal: number;
  paddingVertical: number;
  gap: number;
  borderRadius: number;
  iconSize: number;
}

/** Chọn recipe hiển thị của nút theo variant, appearance, disabled và pressed. */
export function resolveAppButtonVisualRecipe(
  variant: TButtonVariant,
  disabled: boolean,
  appearance: TButtonAppearance = 'filled',
  pressed = false,
): IAppButtonVisualRecipe {
  // Độ mờ: disabled mờ nhất, đang nhấn mờ nhẹ
  const resolvedOpacity = disabled
    ? opacity.disabled
    : pressed
    ? 0.8
    : opacity.full;
  const defaultForeground =
    variant === 'primary'
      ? semanticColors.text.accent
      : semanticColors.text.primary;

  // Các appearance không tô nền đặc (outline, ghost, soft) dùng chung màu chữ mặc định
  if (appearance === 'outline') {
    return {
      backgroundColor: 'transparent',
      borderColor:
        variant === 'primary'
          ? semanticColors.border.accent
          : variant === 'secondaryDark'
          ? semanticColors.border.strong
          : primitiveColors.neutral[0],
      borderWidth: borderWidth.thin,
      foregroundColor: defaultForeground,
      opacity: resolvedOpacity,
    };
  }

  if (appearance === 'ghost') {
    return {
      backgroundColor: 'transparent',
      foregroundColor: defaultForeground,
      opacity: resolvedOpacity,
    };
  }

  if (appearance === 'soft') {
    return {
      backgroundColor: semanticColors.background.surfaceSubtle,
      foregroundColor: defaultForeground,
      opacity: resolvedOpacity,
    };
  }

  // Appearance filled: primary dùng gradient khi hoạt động, rơi về nền đỏ đặc khi disabled
  if (variant === 'primary') {
    if (!disabled) {
      return {
        backgroundColor: 'transparent',
        foregroundColor: semanticColors.text.primary,
        gradient: {
          left: semanticGradients.action.primary.start,
          right: semanticGradients.action.primary.end,
        },
        opacity: resolvedOpacity,
      };
    }

    return {
      backgroundColor: buttonComponentTokens.primary.background,
      foregroundColor: semanticColors.text.primary,
      opacity: resolvedOpacity,
    };
  }

  if (variant === 'secondaryDark') {
    return {
      backgroundColor: buttonComponentTokens.secondaryDark.background,
      foregroundColor: semanticColors.text.primary,
      opacity: resolvedOpacity,
    };
  }

  return {
    backgroundColor: buttonComponentTokens.secondaryLight.background,
    foregroundColor: primitiveColors.neutral[700],
    opacity: resolvedOpacity,
  };
}

/** Chọn recipe kích thước của nút; size `sm` thấp hơn một chút khi không có icon. */
export function resolveAppButtonSizeRecipe(
  size: TButtonSize,
  hasIcon: boolean,
): IAppButtonSizeRecipe {
  if (size === 'lg') {
    return {
      height: 56,
      paddingHorizontal: spacing[12],
      paddingVertical: spacing[8],
      gap: spacing[3],
      borderRadius: radius.xs,
      iconSize: 20,
    };
  }

  if (size === 'md') {
    return {
      height: 48,
      paddingHorizontal: spacing[8],
      paddingVertical: spacing[6],
      gap: spacing[2],
      borderRadius: radius.xs,
      iconSize: 16,
    };
  }

  return {
    height: hasIcon ? 32 : 30,
    paddingHorizontal: spacing[6],
    paddingVertical: 0,
    gap: spacing[2],
    borderRadius: radius.xs,
    iconSize: 16,
  };
}
