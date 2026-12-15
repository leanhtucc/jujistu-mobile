import {
  borderWidth,
  radius,
  semanticColors,
  spacing,
  typography,
} from '@jujistu/shared/theme';

import type { TOtpFieldSize, TOtpFieldStatus } from './otp-field.types';

/** Kích thước ô, khoảng cách và kiểu chữ của ô OTP theo size. */
export interface IOtpFieldSizeRecipe {
  height: number;
  width: number;
  gap: number;
  borderRadius: number;
  textStyle: (typeof typography.heading)[keyof typeof typography.heading];
}

/** Chọn recipe kích thước của ô OTP theo size (`sm` là mặc định). */
export function resolveOtpFieldSizeRecipe(
  size: TOtpFieldSize,
): IOtpFieldSizeRecipe {
  if (size === 'lg') {
    return {
      width: 52,
      height: 64,
      gap: spacing[4],
      borderRadius: radius.xs,
      textStyle: typography.heading.lg,
    };
  }

  if (size === 'md') {
    return {
      width: 48,
      height: 60,
      gap: spacing[4],
      borderRadius: radius.xs,
      textStyle: typography.heading.lg,
    };
  }

  return {
    width: 44,
    height: 56,
    gap: spacing[4],
    borderRadius: radius.xs,
    textStyle: typography.heading.md,
  };
}

/** Chọn màu nền, viền, độ mờ và màu chữ của một ô OTP theo trạng thái lỗi, focus, đã nhập, disabled. */
export function resolveOtpCellVisualRecipe({
  status,
  focused,
  filled,
  disabled,
}: {
  status: TOtpFieldStatus;
  focused: boolean;
  filled: boolean;
  disabled: boolean;
}) {
  const isError = status === 'error';

  return {
    backgroundColor: filled
      ? semanticColors.background.surfaceSubtle
      : semanticColors.background.surfaceElevated,
    borderColor: isError
      ? semanticColors.border.error
      : focused
      ? semanticColors.border.accent
      : semanticColors.border.subtle,
    borderWidth: focused || isError ? borderWidth.medium : borderWidth.thin,
    opacity: disabled ? 0.5 : 1,
    textColor: isError
      ? semanticColors.text.error
      : semanticColors.text.primary,
  };
}
