import React from 'react';
import { StyleSheet, View } from 'react-native';

import { semanticColors } from '@jujistu/shared/theme';

import { PrimaryGradientFill } from '../utils/primary-gradient-fill';

export type TProgressStatus = 'completed' | 'upcoming';

export interface IProgressProps {
  status?: TProgressStatus;
}

/** Một đoạn tiến trình: đoạn đã hoàn thành tô gradient primary, đoạn sắp tới tô màu nền nhạt. */
export function AppProgress({ status = 'completed' }: IProgressProps) {
  const completed = status === 'completed';

  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={[styles.segment, completed ? undefined : styles.upcoming]}
    >
      {completed ? <PrimaryGradientFill /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  segment: {
    width: 200,
    height: 8,
    overflow: 'hidden',
  },
  upcoming: {
    backgroundColor: semanticColors.background.surfaceSubtle,
  },
});
