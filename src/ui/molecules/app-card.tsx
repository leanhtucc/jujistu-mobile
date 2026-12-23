import React from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { radius, semanticColors } from '@jujistu/shared/theme';

export type TCardVariant = 'surface' | 'elevated';

export interface ICardProps {
  readonly children?: React.ReactNode;
  readonly variant?: TCardVariant;
  /** Gập góc trên bên phải theo đường chéo 45 độ như ve áo gi. Mặc định bật. */
  readonly lapel?: boolean;
  /** Đường chỉ khâu nét đứt bên trong; chỉ dùng cho một hai card quan trọng trên mỗi màn hình. */
  readonly stitched?: boolean;
  /** Đường chỉ và viền màu nhấn cho card đang được chọn. */
  readonly selected?: boolean;
  /** Phải trùng màu nền phía sau card để phần gập trông như bị cắt. */
  readonly cutColor?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

// Cạnh của hình vuông dùng để cắt góc ve áo (px)
const LAPEL_SIZE = 14;

/** Card nền surface/elevated với góc ve áo cắt chéo, đường chỉ khâu và viền nổi khi được chọn. */
export function AppCard({
  children,
  variant = 'surface',
  lapel = true,
  stitched = false,
  selected = false,
  cutColor = semanticColors.background.canvas,
  style,
  testID = 'app-card',
}: ICardProps) {
  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor:
            variant === 'elevated'
              ? semanticColors.background.surfaceElevated
              : semanticColors.background.surface,
          borderColor: selected
            ? semanticColors.border.accent
            : semanticColors.border.subtle,
        },
        style,
      ]}
      testID={testID}
    >
      {children}
      {stitched ? (
        <View
          pointerEvents="none"
          style={[
            styles.seam,
            {
              borderColor: selected
                ? semanticColors.stitch.accent
                : semanticColors.stitch.color,
            },
          ]}
          testID={`${testID}-seam`}
        />
      ) : null}
      {lapel ? (
        <View
          pointerEvents="none"
          style={[styles.lapelCut, { backgroundColor: cutColor }]}
          testID={`${testID}-lapel`}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  seam: {
    borderRadius: radius.card - 5,
    borderStyle: 'dashed',
    borderWidth: 1,
    bottom: 5,
    left: 5,
    position: 'absolute',
    right: 5,
    top: 5,
  },
  // Hình vuông xoay 45 độ, đặt tâm ở góc, che đi một tam giác của card.
  lapelCut: {
    height: LAPEL_SIZE * 2,
    position: 'absolute',
    right: -LAPEL_SIZE,
    top: -LAPEL_SIZE,
    transform: [{ rotate: '45deg' }],
    width: LAPEL_SIZE * 2,
  },
});
