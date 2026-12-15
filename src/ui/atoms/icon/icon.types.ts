import type React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { glyphs } from './glyphs';

export interface IGlyphProps {
  size: number;
  color: string;
}

export type TGlyphComponent = React.ComponentType<IGlyphProps>;

/**
 * Union TIconName công khai, suy ra trực tiếp từ registry glyph đã triển khai.
 * Chỉ gồm các glyph VERIFIED_IMPLEMENTED; glyph ứng viên hoặc bị chặn chưa
 * được kiểm duyệt và đăng ký thì không có mặt.
 *
 * Khi registry rỗng (0 glyph đã kiểm duyệt), kiểu này là `never`.
 */
export type TIconName = keyof typeof glyphs;

export interface IIconProps {
  name: TIconName;
  size?: number;
  color?: string;
  accessibilityLabel?: string;
  accessible?: boolean;
  style?: StyleProp<ViewStyle>;
}
