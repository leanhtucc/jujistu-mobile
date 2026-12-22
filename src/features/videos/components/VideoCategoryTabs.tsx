import { semanticColors, typography } from '@jujistu/shared/theme';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

export interface IVideoCategoryTabsProps {
  readonly activeCategory: string;
  readonly categories: readonly string[];
  readonly onChange: (category: string) => void;
}

/** Tab danh mục cuộn ngang để lọc danh sách video; chọn tab gọi `onChange`. */
export function VideoCategoryTabs({
  activeCategory,
  categories,
  onChange,
}: IVideoCategoryTabsProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
    >
      {categories.map(category => {
        const selected = category === activeCategory;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={category}
            onPress={() => onChange(category)}
            style={[styles.tab, selected ? styles.selectedTab : undefined]}
          >
            <Text
              style={[
                styles.label,
                selected ? styles.selectedLabel : undefined,
              ]}
            >
              {category}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: semanticColors.border.default,
  },
  content: {
    minWidth: '100%',
    alignItems: 'flex-end',
  },
  tab: {
    minWidth: 78,
    height: 48,
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  selectedTab: {
    borderBottomColor: semanticColors.text.primary,
  },
  label: {
    ...typography.label.md,
    color: semanticColors.text.tertiary,
  },
  selectedLabel: {
    ...typography.heading.sm,
    color: semanticColors.text.primary,
  },
});
