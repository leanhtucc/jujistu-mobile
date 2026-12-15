import {
  fontFamilies,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';

import type { TToastStatus, TToastStyleVariant } from './toast.types';

/** Màu nền, viền, chữ và icon của toast theo status và kiểu hiển thị. */
export interface IToastColors {
  backgroundColor: string;
  borderColor?: string;
  borderWidth?: number;
  textColor: string;
  titleColor: string;
  iconColor: string;
}

/**
 * Các status chưa có mapping màu trong JUJISTU Design System, được ghi rõ ở đây.
 *
 * Semantic token của JUJISTU hiện chỉ định nghĩa error (`semanticColors.status.error` / `border.error` / `text.error`),
 * chưa có token semantic được duyệt cho success, warning hay information.
 *
 * Theo ràng buộc Phase 8 Batch 8.5:
 * - 'error' dùng token error đã được duyệt.
 * - 'neutral' dùng token surface/text trung tính đã được duyệt.
 * - 'success', 'warning', 'information' tạm dùng style trung tính đã duyệt,
 *   giữ nguyên cấu trúc component nhưng được đánh dấu là chưa có mapping.
 * - KHÔNG dùng màu accent thương hiệu làm màu success/warning tự đặt.
 */
export const unresolvedToastStatuses = new Set<TToastStatus>([
  'success',
  'warning',
  'information',
]);

/** Cho biết status có thuộc nhóm chưa có mapping màu hay không. */
export function isToastStatusUnresolved(status: TToastStatus): boolean {
  return unresolvedToastStatuses.has(status);
}

/** Chọn màu toast theo status và kiểu hiển thị (`style2`/`push` là dạng nền đặc). */
export function resolveToastColors(
  status: TToastStatus = 'neutral',
  styleVariant: TToastStyleVariant = 'style1',
): IToastColors {
  const isPush = styleVariant === 'style2' || styleVariant === 'push';

  if (status === 'error') {
    if (isPush) {
      return {
        backgroundColor: semanticColors.status.error,
        borderWidth: 0,
        textColor: semanticColors.text.primary,
        titleColor: semanticColors.text.primary,
        iconColor: semanticColors.text.primary,
      };
    }
    return {
      backgroundColor: semanticColors.background.surface,
      borderColor: semanticColors.border.error,
      borderWidth: 1,
      textColor: semanticColors.text.error,
      titleColor: semanticColors.text.error,
      iconColor: semanticColors.text.error,
    };
  }

  // Neutral (và fallback neutral đã ghi rõ cho success/warning/information chưa có mapping)
  if (isPush) {
    return {
      backgroundColor: semanticColors.background.surfaceElevated,
      borderColor: semanticColors.border.strong,
      borderWidth: 1,
      textColor: semanticColors.text.primary,
      titleColor: semanticColors.text.primary,
      iconColor: semanticColors.text.primary,
    };
  }

  return {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.strong,
    borderWidth: 1,
    textColor: semanticColors.text.secondary,
    titleColor: semanticColors.text.primary,
    iconColor: semanticColors.text.primary,
  };
}

/** Kích thước và font cố định của toast; số trong comment cuối dòng là giá trị px của token. */
export const toastTheme = {
  borderRadius: radius.md, // 8
  paddingHorizontal: spacing[8], // 16
  paddingVertical: spacing[6], // 12
  gap: spacing[4], // 8
  titleFontFamily: fontFamilies.primary.semiBold,
  messageFontFamily: fontFamilies.primary.regular,
};
