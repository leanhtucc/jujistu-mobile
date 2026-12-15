/**
 * Motion token của design system Jujitsu Mobile.
 * Đường easing là điểm điều khiển cubic-bezier: [x1, y1, x2, y2].
 */
export const motionDuration = {
  fast: 120,
  base: 180,
  slow: 260,
  sweep: 420,
} as const;

export const motionEasing = {
  /** Vào nhanh rồi êm dần: sheet, toggle, nhả nút. */
  grip: [0.2, 0.9, 0.1, 1],
  /** Đóng/ẩn phần tử. */
  release: [0.4, 0, 0.2, 1],
  /** Thanh tiến độ và thanh đai. */
  sweep: [0.65, 0, 0.35, 1],
  /** Vọt quá rồi về (overshoot): chỉ dùng cho nhả nút, dấu stamp và sọc nổi lên. */
  spring: [0.34, 1.56, 0.64, 1],
} as const;

export type TMotionDuration = typeof motionDuration;
export type TMotionEasing = typeof motionEasing;
