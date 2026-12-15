import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { IGlyphProps } from '../../icon.types';
export function LockGlyph({ size, color }: IGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 10V7a5 5 0 0 1 10 0v3h-2V7a3 3 0 0 0-6 0v3H7zM6.5 10h11A2.5 2.5 0 0 1 20 12.5v6a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5v-6A2.5 2.5 0 0 1 6.5 10zM12 13.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM11.2 16.6h1.6v2h-1.6z"
        fill={color}
      />
    </Svg>
  );
}
