import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppTab } from './app-tab';
import type { ITabListProps } from './tab-list.types';

/** Danh sách tab ngang, cuộn được khi `scrollable`; tab đang chọn xác định theo `activeKey`. */
export function AppTabList<Key extends string = string>({
  items,
  activeKey,
  onTabPress,
  size = 'md',
  appearance = 'filled',
  variant = 'primary',
  scrollable = false,
  gap = 8,
  style,
  contentContainerStyle,
  tabStyle,
  testID,
}: ITabListProps<Key>) {
  // Hàng tab dùng chung cho cả dạng cuộn và dạng thường
  const content = (
    <View
      accessibilityRole="tablist"
      style={[styles.row, { gap }, contentContainerStyle]}
    >
      {items.map(item => {
        const selected = item.key === activeKey;

        return (
          <AppTab
            accessibilityLabel={item.accessibilityLabel}
            appearance={appearance}
            disabled={item.disabled}
            key={item.key}
            label={item.label}
            leadingIcon={item.leadingIcon}
            onPress={() => onTabPress(item.key)}
            selected={selected}
            size={size}
            style={tabStyle}
            trailingIcon={item.trailingIcon}
            variant={variant}
          />
        );
      })}
    </View>
  );

  // Dạng cuộn ngang bọc hàng tab trong ScrollView
  if (scrollable) {
    return (
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={style}
        testID={testID}
      >
        {content}
      </ScrollView>
    );
  }

  return (
    <View style={style} testID={testID}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  scrollContent: {
    flexGrow: 0,
  },
});
