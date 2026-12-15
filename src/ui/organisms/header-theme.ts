import {
  radius,
  semanticColors,
  spacing,
  typography,
} from '@jujistu/shared/theme';

import type { TIconName } from '../atoms/icon';
import type { THeaderBackground } from './header.types';

/** Kích thước và khoảng đệm của header; số trong comment cuối dòng là giá trị px của token. */
export const HEADER_THEME = {
  height: 56,
  paddingHorizontal: spacing[8], // 16
  paddingVertical: spacing[4], // 8
  gap: spacing[6], // 12
  borderRadius: radius.none, // 0
} as const;

/** Kích thước nút action của header. */
export const HEADER_ACTION_THEME = {
  width: 40,
  height: 40,
  padding: spacing[2], // 4
  borderRadius: radius.xs, // 4
} as const;

/** Thông số viền nằm bên trong nút action (stroke 1px vẽ lùi vào để không tràn ra ngoài). */
export const HEADER_ACTION_INSIDE_STROKE = {
  strokeWidth: 1,
  inset: 0.5,
  innerRadius: 3.5, // radius.xs (4) - strokeWidth / 2 (0.5)
} as const;

/** Ma trận affine gốc của gradient lấy từ Figma (hai hàng), dùng làm nguồn để suy ra `transform` của SVG. */
export const RAW_FIGMA_HEADER_ACTION_GRADIENT_TRANSFORM = [
  [6.123234262925839e-17, 1, 0],
  [-1, 6.123234262925839e-17, 1],
] as const;

/** Thông số gradient nền của nút action. */
export const HEADER_ACTION_GRADIENT = {
  rawTransform: RAW_FIGMA_HEADER_ACTION_GRADIENT_TRANSFORM,
  // Hai hàng affine [a, c, tx] và [b, d, ty] của Figma được đổi thành ma trận [a, b, c, d, tx, ty] theo thứ tự cột của SVG
  transform: [
    6.123234262925839e-17, -1, 1, 6.123234262925839e-17, 0, 1,
  ] as const,
  stops: [
    { offset: 0, opacity: 0.10000000149011612 },
    { offset: 0.6477574110031128, opacity: 0.019999999552965164 },
    { offset: 1, opacity: 0.20000000298023224 },
  ] as const,
} as const;

/** Kích thước icon hiển thị trong header theo tên icon. */
export const HEADER_ICON_SIZES: Partial<Record<TIconName, number>> = {
  chevronLeft: 24,
  logOut: 20,
  mail: 20,
  settings: 24,
  gem: 20,
  coin: 20,
  bell: 20,
  arrowRight: 20,
  balanceAdd: 14,
  // Icon lối tắt ở Home: Header không dùng nhưng TIconName là union đầy đủ nên vẫn khai báo
  club: 34,
  gift: 34,
  leaderboard: 42,
  live: 40,
  minigame: 34,
  mmaAcademy: 34,
  // Icon tab điều hướng: Header không dùng nhưng TIconName là union đầy đủ nên vẫn khai báo
  homeActive: 24,
  homeInactive: 24,
  shopActive: 24,
  shopInactive: 24,
  tournamentActive: 24,
  tournamentInactive: 24,
  missionActive: 24,
  missionInactive: 24,
  friendsActive: 24,
  friendsInactive: 24,
  athletesActive: 24,
  athletesInactive: 24,
  // Icon duyệt và phát video
  search: 20,
  play: 20,
  volumeUp: 20,
  fullscreenTopLeft: 6,
  fullscreenTopRight: 6,
  fullscreenBottomRight: 6,
  fullscreenBottomLeft: 6,
};

/** Lấy size icon của header; icon chưa khai báo dùng size của `chevronLeft` (24). */
export function resolveHeaderIconSize(icon: TIconName): number {
  return HEADER_ICON_SIZES[icon] ?? HEADER_ICON_SIZES.chevronLeft ?? 24;
}

/** Chọn màu nền header: trong suốt hoặc màu canvas của app. */
export function resolveHeaderBackgroundColor(
  background: THeaderBackground = 'solid',
): string {
  if (background === 'transparent') {
    return 'transparent';
  }
  return semanticColors.background.canvas; // #0C0C0C
}

/** Kiểu chữ tiêu đề header. */
export const HEADER_TITLE_STYLE = {
  ...typography.label.lg,
  color: semanticColors.text.primary,
  textAlign: 'center' as const,
};
