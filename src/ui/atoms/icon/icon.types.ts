import type React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { glyphs } from './glyphs';

export interface GlyphProps {
  size: number;
  color: string;
}

export type GlyphComponent = React.ComponentType<GlyphProps>;

/**
 * Union IconName công khai, suy ra trực tiếp từ registry glyph đã triển khai.
 * Chỉ gồm các glyph VERIFIED_IMPLEMENTED; glyph ứng viên hoặc bị chặn chưa
 * được kiểm duyệt và đăng ký thì không có mặt.
 *
 * Khi registry rỗng (0 glyph đã kiểm duyệt), kiểu này là `never`.
 */
export type IconName = keyof typeof glyphs;

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  accessibilityLabel?: string;
  accessible?: boolean;
  style?: StyleProp<ViewStyle>;
}
