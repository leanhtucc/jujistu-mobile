import type { TextStyle } from 'react-native';

import {
  fontFamilies,
  fontSizes,
  fontWeights,
  semanticColors,
  spacing,
  typography,
} from '@jujistu/shared/theme';

export type TSelectionControlSize = 'sm' | 'md' | 'lg';

// Kích thước ô chọn, độ dày viền, nét dấu và kiểu chữ nhãn của checkbox/radio
interface ISelectionControlSizeRecipe {
  slotSize: number;
  controlSize: number;
  borderWidth: number;
  cornerRadius: number;
  indicatorStrokeWidth: number;
  labelStyle: TextStyle;
}

/** Khoảng cách giữa ô chọn và nhãn. */
export const SELECTION_CONTROL_GAP = spacing[2];

/** Recipe kích thước dùng chung cho checkbox và radio theo size. */
export const selectionControlSizeRecipes: Record<
  TSelectionControlSize,
  ISelectionControlSizeRecipe
> = {
  sm: {
    slotSize: 24,
    controlSize: 14,
    borderWidth: 2,
    cornerRadius: 2,
    indicatorStrokeWidth: 1.5,
    labelStyle: typography.label.sm,
  },
  md: {
    slotSize: 28,
    controlSize: 16.333,
    borderWidth: 2.333,
    cornerRadius: 2.333,
    indicatorStrokeWidth: 1.75,
    labelStyle: typography.label.md,
  },
  lg: {
    slotSize: 36,
    controlSize: 21,
    borderWidth: 3,
    cornerRadius: 3,
    indicatorStrokeWidth: 2.25,
    labelStyle: {
      fontFamily: fontFamilies.primary.medium,
      fontSize: fontSizes[16],
      lineHeight: 24,
      fontWeight: fontWeights.medium,
      letterSpacing: -0.16,
    },
  },
};

/** Màu chữ nhãn của checkbox/radio; mờ hơn khi disabled. */
export function resolveSelectionControlLabelColor(disabled: boolean): string {
  return disabled ? semanticColors.text.tertiary : semanticColors.text.primary;
}
