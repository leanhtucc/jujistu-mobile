import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppIcon, AppPressable } from '@jujistu/ui';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  HOME_SHORTCUTS,
  type THomeMode,
  type IHomeShortcut,
} from '../data/home-content';

const FIGMA_ITEM_WIDTH = 104;
const MIN_COLUMN_GAP = 12;
const TILE_GAP = 10;

/** Tính kích thước lưới lối tắt (3 cột) từ độ rộng cửa sổ để layout thích ứng phone và tablet (ADR-0010). Tách riêng để unit test không cần render. */
export function resolveHomeQuickActionGeometry(windowWidth: number) {
  // Khoảng cách cột bị chặn trong 12-24, ba ô chia đều phần còn lại của lưới (tối đa 600)
  const gridWidth = Math.min(600, Math.max(0, windowWidth - 32));
  const columnGap = Math.min(
    24,
    Math.max(MIN_COLUMN_GAP, (gridWidth - FIGMA_ITEM_WIDTH * 3) / 2),
  );
  const itemWidth = (gridWidth - columnGap * 2) / 3;

  return {
    columnGap,
    gridWidth,
    itemWidth,
  } as const;
}

export interface IHomeQuickActionsProps {
  readonly mode?: THomeMode;
  readonly shortcuts?: ReadonlyArray<IHomeShortcut>;
  readonly onPressAction?: (shortcut: IHomeShortcut) => void;
}

/** Hàng lối tắt (lịch giải, kết quả, vé, video). `mode` là `guest` hoặc `authenticated` (chưa dùng). */
export function HomeQuickActions({
  shortcuts = HOME_SHORTCUTS,
  onPressAction,
}: IHomeQuickActionsProps) {
  const { width } = useWindowDimensions();
  // Bốn ô vừa khít một hàng; nhiều hơn bốn ô thì cuộn ngang
  const tileSize = Math.min(76, Math.floor((width - 32 - TILE_GAP * 3) / 4));

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.root}
    >
      {shortcuts.map(shortcut => (
        <AppPressable
          accessibilityLabel={shortcut.label}
          accessibilityRole="button"
          key={shortcut.key}
          onPress={() => onPressAction?.(shortcut)}
          style={({ pressed }) => [
            styles.card,
            { height: tileSize, width: tileSize },
            pressed && styles.cardPressed,
          ]}
        >
          <View style={styles.iconContainer}>
            <AppIcon
              color={semanticColors.text.accent}
              name={shortcut.iconName}
              size={22}
            />
          </View>
          <Text numberOfLines={1} style={styles.label}>
            {shortcut.label}
          </Text>
        </AppPressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 0,
    marginVertical: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: TILE_GAP,
  },
  card: {
    width: 76,
    height: 76,
    borderRadius: 14,
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  cardPressed: {
    backgroundColor: semanticColors.background.surfaceSubtle,
    borderColor: semanticColors.border.accent,
    transform: [{ scale: 0.94 }],
  },
  iconContainer: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 12,
    letterSpacing: 0.1,
  },
});
