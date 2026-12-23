import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { semanticGradients } from '@jujistu/shared/theme';

export interface IPrimaryGradientFillProps {
  /** `button` là nền nút chính, `primary` là control đang bật (checkbox, toggle, tiến độ). */
  readonly tone?: 'button' | 'primary';
}

/** Lớp SVG gradient ngang phủ kín parent, dùng làm nền cho nút và control đang active. */
export function PrimaryGradientFill({
  tone = 'primary',
}: IPrimaryGradientFillProps) {
  const id = `app-gradient-${tone}`;
  const { start, end } = semanticGradients.action[tone];

  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={id} x1="0%" x2="100%" y1="50%" y2="50%">
          <Stop offset="0" stopColor={start} />
          <Stop offset="1" stopColor={end} />
        </LinearGradient>
      </Defs>
      <Rect fill={`url(#${id})`} height="100%" width="100%" />
    </Svg>
  );
}
