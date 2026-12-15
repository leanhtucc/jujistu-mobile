import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { IGlyphProps } from '../../icon.types';
export function PhoneGlyph({ size, color }: IGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 5v11h8V5H8zM12 17.7a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z"
        fill={color}
      />
    </Svg>
  );
}
