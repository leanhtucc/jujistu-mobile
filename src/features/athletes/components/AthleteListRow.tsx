import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { remoteImage } from '@jujistu/shared/utils/remote-image';
import { AppAvatar, AppIcon, AppMedal, AppPressable } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IAthleteSummary } from '../types/athlete.types';

export interface IAthleteListRowProps {
  readonly athlete: IAthleteSummary;
  readonly onPress?: (athlete: IAthleteSummary) => void;
}

/**
 * Một dòng VĐV trong danh sách: ảnh (chưa có thì chữ cái đầu của tên), tên, đoàn, nội dung thi và số HCV (ẩn khi chưa có); bấm vào thì báo VĐV qua `onPress`.
 * Được memo vì danh sách dài: truyền `onPress` ổn định để gõ tìm kiếm không render lại dòng cũ.
 */
export const AthleteListRow = React.memo(function AthleteRow({
  athlete,
  onPress,
}: IAthleteListRowProps) {
  const hasGold = athlete.goldMedals > 0;
  const label = [
    athlete.name,
    athlete.team,
    athlete.division,
    ...(hasGold ? [`${athlete.goldMedals} huy chương vàng`] : []),
  ].join(', ');

  return (
    <AppPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={() => onPress?.(athlete)}
      style={({ pressed }) => [styles.root, pressed ? styles.pressed : null]}
      testID={`athlete-row-${athlete.id}`}
    >
      <AppAvatar
        belt={athlete.belt}
        name={athlete.name}
        size={46}
        source={athlete.avatarUrl ? remoteImage(athlete.avatarUrl) : undefined}
      />
      <View style={styles.text}>
        <Text style={styles.name}>{athlete.name}</Text>
        <Text style={styles.meta}>
          {athlete.team} · {athlete.division}
        </Text>
      </View>
      {hasGold ? (
        <View style={styles.gold}>
          <Text style={styles.goldCount}>{athlete.goldMedals}</Text>
          <AppMedal metal="gold" size={24} />
        </View>
      ) : null}
      <AppIcon
        accessible={false}
        color={semanticColors.icon.tertiary}
        name="arrowRight"
        size={16}
      />
    </AppPressable>
  );
});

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
  gold: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  goldCount: {
    ...dsTypography.counter,
    color: semanticColors.text.highlight,
    fontSize: 14,
  },
});
