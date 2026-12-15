import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { HeaderActionComponent } from './header-action';
import {
  HEADER_ACTION_THEME,
  HEADER_THEME,
  HEADER_TITLE_STYLE,
  resolveHeaderBackgroundColor,
  resolveHeaderIconSize,
} from './header-theme';
import type { IHeaderProps } from './header.types';

/**
 * Header điều hướng v1 (organism) gồm 3 cột đối xứng:
 * [Nút quay lại: 40px] - [Gap: 12px] - [Tiêu đề: flex 1] - [Gap: 12px] - [Action bên phải/Spacer: 40px]
 *
 * Quy tắc kiến trúc:
 * - PARENT_OWNS_SAFE_AREA: chiều cao cố định 56px, phần inset phía trên do parent xử lý.
 * - Không phụ thuộc router: callback được truyền qua props.
 * - Tiêu đề luôn nằm giữa dù có hay không có action bên phải.
 */
export function AppHeader({
  title,
  onBackPress,
  backAccessibilityLabel,
  background = 'solid',
  trailingAction,
}: IHeaderProps) {
  // Màu nền header theo kiểu solid hoặc transparent
  const backgroundColor = resolveHeaderBackgroundColor(background);

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Slot đầu: nút quay lại (bắt buộc) */}
      <HeaderActionComponent
        icon="chevronLeft"
        onPress={onBackPress}
        accessibilityLabel={backAccessibilityLabel}
        iconSize={24}
      />

      {/* Slot giữa: tiêu đề, bị giới hạn bề ngang để giữ đối xứng */}
      <View style={styles.titleContainer}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          ellipsizeMode="tail"
          style={HEADER_TITLE_STYLE}
        >
          {title}
        </Text>
      </View>

      {/* Slot cuối: action bấm được, hoặc spacer 40x40 không tương tác để tiêu đề vẫn ở giữa */}
      {trailingAction ? (
        <HeaderActionComponent
          icon={trailingAction.icon}
          onPress={trailingAction.onPress}
          accessibilityLabel={trailingAction.accessibilityLabel}
          iconSize={resolveHeaderIconSize(trailingAction.icon)}
        />
      ) : (
        <View
          style={styles.spacer}
          accessible={false}
          importantForAccessibility="no"
          accessibilityElementsHidden={true}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: HEADER_THEME.height,
    paddingHorizontal: HEADER_THEME.paddingHorizontal,
    paddingVertical: HEADER_THEME.paddingVertical,
    gap: HEADER_THEME.gap,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: HEADER_THEME.borderRadius,
    borderWidth: 0,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: HEADER_ACTION_THEME.width,
    height: HEADER_ACTION_THEME.height,
  },
});
