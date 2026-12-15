import React from 'react';
import { AppPressable } from '../atoms/app-pressable';
import { StyleSheet, Text } from 'react-native';

import { dsTypography, radius, semanticColors } from '@jujistu/shared/theme';

export interface IChipProps {
  readonly label: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

/** Chip lọc/chọn dạng nút; chip đang chọn đổi màu accent và nghiêng nhẹ. */
export function AppChip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
  testID,
}: IChipProps) {
  return (
    <AppPressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.root,
        selected ? styles.selected : styles.idle,
        // Chip đang chọn nghiêng nhẹ như một dải băng dính (theo design system).
        selected ? styles.tilt : null,
        pressed ? styles.pressed : null,
      ]}
      testID={testID}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: selected
              ? semanticColors.text.accent
              : semanticColors.text.secondary,
          },
        ]}
      >
        {label}
      </Text>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    borderRadius: radius.md,
    flexShrink: 0,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  idle: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.default,
  },
  selected: {
    backgroundColor: semanticColors.background.accentTint,
    borderColor: semanticColors.border.accent,
  },
  tilt: { transform: [{ rotate: '-2deg' }] },
  pressed: { transform: [{ scale: 0.97 }] },
  label: dsTypography.bodyStrong,
});
