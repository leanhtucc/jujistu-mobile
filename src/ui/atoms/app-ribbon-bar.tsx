import React from 'react';
import { StyleSheet, View } from 'react-native';

import { semanticColors } from '@jujistu/shared/theme';

// Thứ tự màu trên logo Đại hội
const COLORS = [
  semanticColors.brand.red,
  semanticColors.brand.orange,
  semanticColors.brand.yellow,
  semanticColors.brand.green,
  semanticColors.brand.cyan,
  semanticColors.brand.blue,
] as const;

/** Dải 6 màu của logo Đại hội, trải hết bề ngang parent; chỉ để trang trí. */
export function AppRibbonBar() {
  return (
    <View pointerEvents="none" style={styles.root} testID="app-ribbon-bar">
      {COLORS.map(color => (
        <View key={color} style={[styles.cell, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', height: 4, width: '100%' },
  cell: { flex: 1 },
});
