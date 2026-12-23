import { Platform } from 'react-native';

/**
 * Kiến trúc font family nguyên thuỷ. Font runtime được link trong project native Android và iOS;
 * tên family theo từng nền tảng giúp việc chọn weight luôn ổn định.
 */
export const fontFamilies = {
  primary: {
    regular: Platform.select({
      ios: 'Barlow',
      android: 'Barlow-Regular',
      default: 'Barlow',
    }),
    medium: Platform.select({
      ios: 'Barlow',
      android: 'Barlow-Medium',
      default: 'Barlow',
    }),
    semiBold: Platform.select({
      ios: 'Barlow',
      android: 'Barlow-SemiBold',
      default: 'Barlow',
    }),
    bold: Platform.select({
      ios: 'Barlow',
      android: 'Barlow-Bold',
      default: 'Barlow',
    }),
  },
  display: {
    regular: Platform.select({
      ios: 'Esport Woglen',
      android: 'EsportWoglen-Regular',
      default: 'Esport Woglen',
    }),
  },
  /** Design system Jujitsu Mobile: tiêu đề, số liệu, nút (ADR 0018). */
  heading: {
    bold: 'BricolageGrotesque-Bold',
    extraBold: 'BricolageGrotesque-ExtraBold',
  },
  /** Design system Jujitsu Mobile: văn bản nội dung, đủ dấu tiếng Việt. */
  body: {
    regular: 'BeVietnamPro-Regular',
    medium: 'BeVietnamPro-Medium',
    semiBold: 'BeVietnamPro-SemiBold',
  },
  /** Design system Jujitsu Mobile: overline, bộ đếm giờ, số đếm. */
  mono: {
    medium: 'JetBrainsMono-Medium',
  },
} as const;

export const fontSizes = {
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  18: 18,
  20: 20,
  24: 24,
  28: 28,
  32: 32,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semiBold: '600',
  // Android: tên family đã chứa độ đậm. Weight từ 700 khiến React Native tìm file `<family>_bold.ttf`,
  // không thấy thì rơi về font hệ thống, nên phải giữ 400.
  bold: Platform.select<'400' | '700'>({ android: '400', default: '700' }),
} as const;

export const lineHeights = {
  10: 10,
  12: 12,
  14: 14,
  15: 15,
  18: 18,
  19.6: 19.6,
  20: 20,
  23.4: 23.4,
  27: 27,
  30: 30,
} as const;

export const letterSpacings = {
  none: 0,
  tight10: -0.1,
  tight12: -0.12,
  tight14: -0.14,
  tight16: -0.16,
  tight18: -0.18,
} as const;

export type TFontFamilies = typeof fontFamilies;
export type TFontSizes = typeof fontSizes;
export type TFontWeights = typeof fontWeights;
export type TLineHeights = typeof lineHeights;
export type TLetterSpacings = typeof letterSpacings;
