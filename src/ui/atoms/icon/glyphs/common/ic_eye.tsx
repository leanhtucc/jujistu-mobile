import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { IGlyphProps } from '../../icon.types';
export function EyeGlyph({ size, color }: IGlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 5C6.5 5 2.7 9.2 1.3 11.4a1.2 1.2 0 0 0 0 1.2C2.7 14.8 6.5 19 12 19s9.3-4.2 10.7-6.4a1.2 1.2 0 0 0 0-1.2C21.3 9.2 17.5 5 12 5zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
        fill={color}
      />
    </Svg>
  );
}
