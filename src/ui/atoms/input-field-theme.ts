import {
  borderWidth,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';

import type { TInputFieldSize } from './input-field.types';

/** Trạng thái hiển thị của ô nhập, suy ra từ error, disabled, focus và giá trị. */
export type TInputVisualState =
  | 'default'
  | 'focused'
  | 'filled'
  | 'disabled'
  | 'error';

/** Kích thước, khoảng đệm và viền của ô nhập theo size. */
export interface IInputFieldSizeRecipe {
  height: number;
  paddingHorizontal: number;
  paddingVertical: number;
  gap: number;
  borderRadius: number;
  borderWidth: number;
}

/** Màu sắc và độ mờ của ô nhập theo trạng thái hiển thị. */
export interface IInputFieldVisualRecipe {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  placeholderColor: string;
  opacity: number;
  usesFocusedGradient: boolean;
}

// Màu nền riêng của ô nhập
const inputFieldComponentTokens = {
  surface: semanticColors.background.field,
  border: semanticColors.border.strong,
} as const;

/** Thông số gradient viền khi ô nhập đang focus. */
export const inputFieldFocusedGradient = {
  // Hai hàng affine của Figma được đổi thành ma trận [a, b, c, d, tx, ty] theo thứ tự cột của SVG
  transform: [
    6.123234262925839e-17, -1, 1, 6.123234262925839e-17, 0, 1,
  ] as const,
  stops: [
    { offset: 0, opacity: 0.10000000149011612 },
    { offset: 0.6477574110031128, opacity: 0.019999999552965164 },
    { offset: 1, opacity: 0.20000000298023224 },
  ] as const,
} as const;

/** Xác định trạng thái hiển thị; thứ tự ưu tiên: error, disabled, focused, filled, default. */
export function resolveInputVisualState({
  error,
  focused,
  disabled = false,
  value,
}: {
  error: boolean;
  focused: boolean;
  disabled?: boolean;
  value: string;
}): TInputVisualState {
  if (error) {
    return 'error';
  }

  if (disabled) {
    return 'disabled';
  }

  if (focused) {
    return 'focused';
  }

  if (value.length > 0) {
    return 'filled';
  }

  return 'default';
}

/** Chọn recipe kích thước của ô nhập theo size (`sm` là mặc định). */
export function resolveInputFieldSizeRecipe(
  size: TInputFieldSize,
): IInputFieldSizeRecipe {
  if (size === 'lg') {
    return {
      height: 62,
      paddingHorizontal: spacing[8],
      paddingVertical: spacing[8],
      gap: spacing[3],
      borderRadius: radius.xs,
      borderWidth: borderWidth.thin,
    };
  }

  return {
    height: size === 'md' ? 52 : 40,
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[5],
    gap: spacing[3],
    borderRadius: radius.xs,
    borderWidth: borderWidth.thin,
  };
}

/** Chọn recipe màu sắc của ô nhập theo trạng thái hiển thị. */
export function resolveInputFieldVisualRecipe(
  state: TInputVisualState,
): IInputFieldVisualRecipe {
  // Phần dùng chung cho mọi trạng thái, từng trạng thái ghi đè phần khác biệt
  const common = {
    backgroundColor: inputFieldComponentTokens.surface,
    borderColor: inputFieldComponentTokens.border,
    opacity: 1,
  } as const;

  if (state === 'error') {
    return {
      ...common,
      borderColor: semanticColors.border.error,
      textColor: semanticColors.text.error,
      placeholderColor: semanticColors.text.error,
      usesFocusedGradient: false,
    };
  }

  if (state === 'focused') {
    return {
      ...common,
      textColor: semanticColors.text.primary,
      placeholderColor: semanticColors.text.tertiary,
      usesFocusedGradient: true,
    };
  }

  if (state === 'disabled') {
    return {
      ...common,
      textColor: semanticColors.text.tertiary,
      placeholderColor: semanticColors.text.tertiary,
      opacity: 0.5,
      usesFocusedGradient: false,
    };
  }

  return {
    ...common,
    textColor:
      state === 'filled'
        ? semanticColors.text.primary
        : semanticColors.text.tertiary,
    placeholderColor: semanticColors.text.tertiary,
    usesFocusedGradient: false,
  };
}
