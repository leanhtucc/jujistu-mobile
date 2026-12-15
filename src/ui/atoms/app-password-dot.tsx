import React from 'react';
import { StyleSheet, View } from 'react-native';

import { borderWidth, radius, semanticColors } from '@jujistu/shared/theme';

export type TPasswordDotSize = 'small' | 'medium' | 'large';
export type TPasswordDotState = 'filled' | 'empty' | 'disabled';

export interface IPasswordDotProps {
  size?: TPasswordDotSize;
  state?: TPasswordDotState;
}

const dimensions: Record<TPasswordDotSize, number> = {
  small: 8,
  medium: 10,
  large: 12,
};

const stateStyles = StyleSheet.create({
  filled: {
    backgroundColor: semanticColors.icon.primary,
    borderColor: 'transparent',
  },
  empty: {
    backgroundColor: semanticColors.background.surfaceSubtle,
    borderColor: semanticColors.border.strong,
  },
  disabled: {
    backgroundColor: semanticColors.icon.tertiary,
    borderColor: 'transparent',
  },
});

/** Chấm tròn biểu diễn một ký tự mật khẩu/PIN theo trạng thái filled, empty hoặc disabled. */
export function AppPasswordDot({
  size = 'small',
  state = 'filled',
}: IPasswordDotProps) {
  const dimension = dimensions[size];

  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={[
        styles.dot,
        stateStyles[state],
        { width: dimension, height: dimension },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: {
    borderWidth: borderWidth.thin,
    borderRadius: radius.full,
  },
});
