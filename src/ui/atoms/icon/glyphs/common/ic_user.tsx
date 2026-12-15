import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { IGlyphProps } from '../../icon.types';
export function UserGlyph({ size, color }: IGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 3.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM4 20c0-3.6 3.6-6 8-6s8 2.4 8 6v1H4v-1z"
        fill={color}
      />
    </Svg>
  );
}
