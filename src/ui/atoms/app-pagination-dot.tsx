import React from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, semanticColors } from '@jujistu/shared/theme';

import { PrimaryGradientFill } from '../utils/primary-gradient-fill';

export type TPaginationDotSize = 'small' | 'medium' | 'large';

export interface IPaginationDotProps {
  size?: TPaginationDotSize;
  active?: boolean;
}

// Chiều cao chấm và độ rộng khi active (chấm active kéo dài thành viên thuốc)
const sizeRecipes = {
  small: { height: 6, activeWidth: 16 },
  medium: { height: 8, activeWidth: 20 },
  large: { height: 10, activeWidth: 24 },
} as const;

/** Chấm phân trang; chấm active dài hơn và tô gradient primary. */
export function AppPaginationDot({
  size = 'small',
  active = false,
}: IPaginationDotProps) {
  const recipe = sizeRecipes[size];

  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={[
        styles.dot,
        {
          width: active ? recipe.activeWidth : recipe.height,
          height: recipe.height,
          backgroundColor: active ? undefined : semanticColors.icon.tertiary,
        },
      ]}
    >
      {active ? <PrimaryGradientFill /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    overflow: 'hidden',
    borderRadius: radius.full,
  },
});
