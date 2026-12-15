import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomNavigationItem } from './bottom-navigation-item';
import { BOTTOM_NAV_THEME } from './bottom-navigation-theme';
import type {
  IAppBottomNavigationProps,
  IBottomNavigationItemData,
} from './bottom-navigation.types';

/**
 * Thanh Bottom Navigation v1 (organism), điều khiển từ ngoài và dựng từ dữ liệu `items`.
 *
 * Quy tắc kiến trúc:
 * - PARENT_OWNS_SAFE_AREA: chỉ vẽ phần thanh (paddingBottom=0), vùng safe area phía dưới do parent cung cấp.
 * - Không phụ thuộc thư viện điều hướng hay cấu hình icon của sản phẩm; chuyển tab qua onItemPress.
 * - NO_CUSTOM_PRESSED_VISUAL_IN_V1: không có hiệu ứng pressed tuỳ biến (opacity/scale/ripple).
 *
 * Mỗi item giữ một slot icon cố định 36×36 để đổi trạng thái không làm lệch layout;
 * nhãn tab đang active tô gradient SVG (#A70100 → #FE8B33) bằng react-native-svg.
 *
 * Figma chuẩn: NwZDju5WlLK9Ltxd7nYLnt — 25063:61935 (Menu simple).
 */
export function AppBottomNavigation<Key extends string = string>({
  items,
  activeKey,
  onItemPress,
}: IAppBottomNavigationProps<Key>) {
  return (
    <View accessibilityRole="tablist" style={styles.container}>
      {items.map(item => (
        <BottomNavigationItem
          isActive={item.key === activeKey}
          item={item as IBottomNavigationItemData<Key>}
          key={item.key}
          onPress={onItemPress}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: BOTTOM_NAV_THEME.backgroundColor,
    borderTopColor: BOTTOM_NAV_THEME.topBorderColor,
    borderTopWidth: BOTTOM_NAV_THEME.topBorderWidth,
    flexDirection: 'row',
    gap: BOTTOM_NAV_THEME.itemGap,
    paddingBottom: BOTTOM_NAV_THEME.paddingBottom,
    paddingHorizontal: BOTTOM_NAV_THEME.paddingHorizontal,
    paddingTop: BOTTOM_NAV_THEME.paddingTop,
  },
});
