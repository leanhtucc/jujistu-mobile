import React from 'react';
import { View } from 'react-native';

import { semanticColors } from '@jujistu/shared/theme';

import { glyphs } from './glyphs';
import type { TGlyphComponent, IIconProps } from './icon.types';

export interface IAppIconPresentationProps {
  Glyph?: TGlyphComponent;
  size?: number;
  color?: string;
  accessibilityLabel?: string;
  accessible?: boolean;
  style?: IIconProps['style'];
}

/** Component hiển thị thuần tuý, dùng làm điểm tách nội bộ để test. */
export function AppIconPresentation({
  Glyph,
  size = 24,
  color = semanticColors.icon.primary,
  accessibilityLabel,
  accessible,
  style,
}: IAppIconPresentationProps) {
  // Không có glyph thì không vẽ gì
  if (!Glyph) {
    return null;
  }

  // Icon chỉ được đọc bởi screen reader khi có nhãn hoặc được bật rõ ràng
  const isAccessible = accessible ?? Boolean(accessibilityLabel);

  return (
    <View
      style={style}
      accessible={isAccessible}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={isAccessible ? 'yes' : 'no'}
      accessibilityElementsHidden={!isAccessible}
    >
      <Glyph size={size} color={color} />
    </View>
  );
}

/** Icon nền tảng của JUJISTU, tra glyph theo tên; hành vi tương tác thuộc về component cha. */
export function AppIcon({
  name,
  size,
  color,
  accessibilityLabel,
  accessible,
  style,
}: IIconProps) {
  const Glyph = (glyphs as Record<string, TGlyphComponent | undefined>)[name];

  return (
    <AppIconPresentation
      Glyph={Glyph}
      size={size}
      color={color}
      accessibilityLabel={accessibilityLabel}
      accessible={accessible}
      style={style}
    />
  );
}
