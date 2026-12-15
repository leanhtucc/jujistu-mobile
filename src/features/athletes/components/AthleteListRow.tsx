import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppAvatar, AppIcon, AppPressable } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IAthleteSummary } from '../types/athlete.types';

export interface IAthleteListRowProps {
  readonly athlete: IAthleteSummary;
  readonly onPress?: (athlete: IAthleteSummary) => void;
}

/** Một dòng VĐV trong danh sách: avatar, tên, đoàn, nội dung thi và số HCV; bấm vào thì báo VĐV qua `onPress`. */
export function AthleteListRow({ athlete, onPress }: IAthleteListRowProps) {
  return (
    <AppPressable
      accessibilityLabel={`${athlete.name}, ${athlete.team}, ${athlete.division}, ${athlete.goldMedals} huy chương vàng`}
      accessibilityRole="button"
      onPress={() => onPress?.(athlete)}
      style={({ pressed }) => [styles.root, pressed ? styles.pressed : null]}
      testID={`athlete-row-${athlete.id}`}
    >
      <AppAvatar belt={athlete.belt} name={athlete.name} size={46} />
      <View style={styles.text}>
        <Text style={styles.name}>{athlete.name}</Text>
        <Text style={styles.meta}>
          {athlete.team} · {athlete.division}
        </Text>
      </View>
      <View style={styles.gold}>
        <Text style={styles.goldCount}>{athlete.goldMedals}</Text>
        <Text style={styles.goldLabel}>HCV</Text>
      </View>
      <AppIcon
        accessible={false}
        color={semanticColors.icon.tertiary}
        name="arrowRight"
        size={16}
      />
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  pressed: { opacity: 0.8 },
  text: { flex: 1, minWidth: 0 },
  name: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  meta: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
  },
  gold: { alignItems: 'flex-end', gap: 3 },
  goldCount: {
    ...dsTypography.counter,
    color: semanticColors.text.accent,
    fontSize: 14,
  },
  goldLabel: { ...dsTypography.overline, color: semanticColors.text.tertiary },
});
