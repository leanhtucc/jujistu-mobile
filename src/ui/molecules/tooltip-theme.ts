import type { ViewStyle } from 'react-native';

import {
  fontFamilies,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';

import type { TTooltipDirection, TTooltipStyle } from './tooltip.types';

/** Màu nền, viền và chữ của tooltip theo kiểu hiển thị. */
export interface ITooltipColors {
  backgroundColor: string;
  borderColor?: string;
  borderWidth?: number;
  textColor: string;
}

/** Kích thước mũi tên của tooltip (px). */
export const ARROW_HEIGHT = 8;
export const ARROW_WIDTH = 16;

/** Chọn màu tooltip theo kiểu `solid` (mặc định) hoặc `soft`. */
export function resolveTooltipColors(
  styleVariant: TTooltipStyle = 'solid',
): ITooltipColors {
  if (styleVariant === 'soft') {
    return {
      backgroundColor: semanticColors.background.surfaceSubtle,
      borderColor: semanticColors.border.subtle,
      borderWidth: 1,
      textColor: semanticColors.text.primary,
    };
  }

  return {
    backgroundColor: semanticColors.background.surfaceElevated,
    borderColor: semanticColors.border.strong,
    borderWidth: 1,
    textColor: semanticColors.text.primary,
  };
}

/** Style sắp xếp mũi tên và bong bóng theo hướng của tooltip. */
export function getTooltipDirectionStyle(
  direction: TTooltipDirection,
): ViewStyle {
  switch (direction) {
    case 'top':
      return {
        alignItems: 'center',
        flexDirection: 'column',
      };
    case 'bottom':
      return {
        alignItems: 'center',
        flexDirection: 'column-reverse',
      };
    case 'left':
      return {
        alignItems: 'center',
        flexDirection: 'row',
      };
    case 'right':
      return {
        alignItems: 'center',
        flexDirection: 'row-reverse',
      };
  }
}

/** Kích thước và toạ độ đa giác SVG của mũi tên theo hướng tooltip. */
export function getArrowSvgProps(direction: TTooltipDirection) {
  switch (direction) {
    case 'top':
      return {
        width: ARROW_WIDTH,
        height: ARROW_HEIGHT,
        points: `0,0 ${ARROW_WIDTH},0 ${ARROW_WIDTH / 2},${ARROW_HEIGHT}`,
      };
    case 'bottom':
      return {
        width: ARROW_WIDTH,
        height: ARROW_HEIGHT,
        points: `${
          ARROW_WIDTH / 2
        },0 ${ARROW_WIDTH},${ARROW_HEIGHT} 0,${ARROW_HEIGHT}`,
      };
    case 'left':
      return {
        width: ARROW_HEIGHT,
        height: ARROW_WIDTH,
        points: `0,0 0,${ARROW_WIDTH} ${ARROW_HEIGHT},${ARROW_WIDTH / 2}`,
      };
    case 'right':
      return {
        width: ARROW_HEIGHT,
        height: ARROW_WIDTH,
        points: `${ARROW_HEIGHT},0 ${ARROW_HEIGHT},${ARROW_WIDTH} 0,${
          ARROW_WIDTH / 2
        }`,
      };
  }
}

/** Kích thước và font cố định của tooltip; số trong comment cuối dòng là giá trị px của token. */
export const tooltipTheme = {
  borderRadius: radius.md, // 8
  paddingHorizontal: spacing[8], // 16
  paddingVertical: spacing[5], // 10
  fontFamily: fontFamilies.primary.medium,
};
