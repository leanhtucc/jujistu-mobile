import { useMemo } from 'react';
import { PixelRatio, type ScaledSize, useWindowDimensions } from 'react-native';

/**
 * Hệ responsive dựa trên kích thước cửa sổ React Native đang dùng được, không dựa vào model máy,
 * nên layout vẫn đúng khi xoay màn hình, split-screen, Stage Manager, Display Zoom và đổi cỡ hiển thị Android.
 *
 * Ví dụ điển hình (dp/pt logic, thay đổi theo cài đặt hệ thống):
 * - compactPhone: iPhone SE đời cũ và điện thoại Android màn hẹp
 * - phone: Pixel 2/3, iPhone thường (không Max) và điện thoại Android phổ thông
 * - largePhone: Pixel 7/8/9 Pro, iPhone Pro Max và màn phụ của Android gập
 * - tablet: iPad mini, iPad thường, Pixel Tablet và tablet Android cỡ vừa
 * - largeTablet: iPad Pro lớn và tablet Android cỡ lớn
 */
export type TResponsiveSizeClass =
  | 'compactPhone'
  | 'phone'
  | 'largePhone'
  | 'tablet'
  | 'largeTablet';

export type TResponsiveOrientation = 'portrait' | 'landscape';

export interface IResponsiveMetrics extends ScaledSize {
  readonly sizeClass: TResponsiveSizeClass;
  readonly orientation: TResponsiveOrientation;
  readonly shortestSide: number;
  readonly longestSide: number;
  readonly isPortrait: boolean;
  readonly isLandscape: boolean;
  readonly isPhone: boolean;
  readonly isTablet: boolean;
  readonly isCompactPhone: boolean;
  readonly isLargePhone: boolean;
  readonly isLargeTablet: boolean;
}

export interface IResponsiveValues<T> {
  readonly compactPhone: T;
  readonly phone?: T;
  readonly largePhone?: T;
  readonly tablet?: T;
  readonly largeTablet?: T;
}

export interface IResponsiveScaleOptions {
  readonly baseShortestSide?: number;
  readonly minScale?: number;
  readonly maxScale?: number;
  readonly roundToPixel?: boolean;
}

export const responsiveBreakpoints = Object.freeze({
  compactLongestSide: 700,
  compactShortestSide: 360,
  phoneLongestSide: 850,
  phoneShortestSide: 400,
  tabletShortestSide: 600,
  largeTabletShortestSide: 900,
});

/**
 * Phân loại cửa sổ (compactPhone ... largeTablet) và hướng màn hình từ kích thước.
 * Hàm thuần nên test được mà không cần React Native.
 */
export function resolveResponsiveMetrics(
  window: Pick<ScaledSize, 'width' | 'height' | 'scale' | 'fontScale'>,
): IResponsiveMetrics {
  // Tính cạnh ngắn/dài và hướng màn hình
  const shortestSide = Math.min(window.width, window.height);
  const longestSide = Math.max(window.width, window.height);
  const isLandscape = window.width > window.height;
  let sizeClass: TResponsiveSizeClass;

  // Chọn size class theo breakpoint, từ nhỏ đến lớn; phone/compactPhone xét cả cạnh dài
  if (
    shortestSide < responsiveBreakpoints.compactShortestSide ||
    longestSide < responsiveBreakpoints.compactLongestSide
  ) {
    sizeClass = 'compactPhone';
  } else if (
    shortestSide < responsiveBreakpoints.phoneShortestSide ||
    longestSide < responsiveBreakpoints.phoneLongestSide
  ) {
    sizeClass = 'phone';
  } else if (shortestSide < responsiveBreakpoints.tabletShortestSide) {
    sizeClass = 'largePhone';
  } else if (shortestSide < responsiveBreakpoints.largeTabletShortestSide) {
    sizeClass = 'tablet';
  } else {
    sizeClass = 'largeTablet';
  }

  // Dựng metrics kèm các cờ tiện dụng (isPhone, isTablet...)
  const isTablet = sizeClass === 'tablet' || sizeClass === 'largeTablet';

  return {
    ...window,
    sizeClass,
    orientation: isLandscape ? 'landscape' : 'portrait',
    shortestSide,
    longestSide,
    isPortrait: !isLandscape,
    isLandscape,
    isPhone: !isTablet,
    isTablet,
    isCompactPhone: sizeClass === 'compactPhone',
    isLargePhone: sizeClass === 'largePhone',
    isLargeTablet: sizeClass === 'largeTablet',
  };
}

/** Hook trả về metrics của cửa sổ hiện tại; tính lại khi kích thước hoặc font scale đổi. */
export function useResponsive(): IResponsiveMetrics {
  const { fontScale, height, scale, width } = useWindowDimensions();

  return useMemo(
    () => resolveResponsiveMetrics({ fontScale, height, scale, width }),
    [fontScale, height, scale, width],
  );
}

/**
 * Chọn giá trị theo size class hiện tại. Class thiếu kế thừa từ class nhỏ hơn gần nhất
 * nên chỉ bắt buộc có `compactPhone`.
 */
export function selectResponsiveValue<T>(
  metrics: Pick<IResponsiveMetrics, 'sizeClass'>,
  values: IResponsiveValues<T>,
): T {
  // Thứ tự class từ nhỏ đến lớn; duyệt tới class hiện tại, giá trị nào có thì ghi đè giá trị trước
  const orderedClasses: readonly TResponsiveSizeClass[] = [
    'compactPhone',
    'phone',
    'largePhone',
    'tablet',
    'largeTablet',
  ];
  const currentIndex = orderedClasses.indexOf(metrics.sizeClass);
  let selected = values.compactPhone;

  for (let index = 1; index <= currentIndex; index += 1) {
    const candidate = values[orderedClasses[index]];
    if (candidate !== undefined) {
      selected = candidate;
    }
  }

  return selected;
}

/** Chọn giá trị theo hướng portrait hoặc landscape. */
export function selectOrientationValue<T>(
  metrics: Pick<IResponsiveMetrics, 'orientation'>,
  values: Readonly<{ portrait: T; landscape: T }>,
): T {
  return values[metrics.orientation];
}

/**
 * Scale một giá trị thiết kế theo cạnh ngắn, rồi kẹp trong [minScale, maxScale] để tablet không
 * ra control quá to. Cố ý không chia font scale để vẫn tôn trọng cỡ chữ accessibility của React Native.
 */
export function scaleResponsiveValue(
  value: number,
  metrics: Pick<IResponsiveMetrics, 'shortestSide'>,
  options: IResponsiveScaleOptions = {},
): number {
  const {
    baseShortestSide = 390,
    minScale = 0.88,
    maxScale = 1.3,
    roundToPixel = true,
  } = options;
  // Hệ số scale so với màn thiết kế, kẹp trong khoảng cho phép, rồi làm tròn theo pixel nếu cần
  const rawScale = metrics.shortestSide / baseShortestSide;
  const scale = Math.min(maxScale, Math.max(minScale, rawScale));
  const result = value * scale;

  return roundToPixel ? PixelRatio.roundToNearestPixel(result) : result;
}

/**
 * Bề rộng cột nội dung căn giữa: cửa sổ trừ hai bên gutter, giới hạn tối đa theo size class
 * (520 phone ... 960 largeTablet).
 */
export function getResponsiveContentWidth(
  metrics: Pick<IResponsiveMetrics, 'width' | 'sizeClass'>,
  horizontalGutter = 16,
): number {
  // Chiều rộng khả dụng sau gutter, rồi kẹp theo trần của từng size class
  const availableWidth = Math.max(0, metrics.width - horizontalGutter * 2);
  const maxWidth = selectResponsiveValue(metrics, {
    compactPhone: availableWidth,
    phone: 520,
    largePhone: 600,
    tablet: 720,
    largeTablet: 960,
  });

  return Math.min(availableWidth, maxWidth);
}
