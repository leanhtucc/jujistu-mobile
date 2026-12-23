import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { semanticColors } from '@jujistu/shared/theme';

import { AppIcon } from '../atoms/icon/app-icon';
import {
  BOTTOM_NAV_ACTIVE_LABEL_GRADIENT,
  BOTTOM_NAV_ICON_SLOT,
  BOTTOM_NAV_INACTIVE_LABEL_COLOR,
  BOTTOM_NAV_LABEL_STYLE,
} from './bottom-navigation-theme';
import type {
  TBottomNavigationIconSlot,
  IBottomNavigationItemData,
} from './bottom-navigation.types';

// Chiều cao vùng SVG của nhãn lấy theo lineHeight của kiểu chữ nhãn
const GRADIENT_LABEL_HEIGHT = BOTTOM_NAV_LABEL_STYLE.lineHeight as number;

/** Kích thước mặc định khi vẽ glyph AppIcon trong slot 36×36. */
const DEFAULT_ICON_NAME_SIZE = 28;

/** Type guard: cho biết slot có phải biến thể mới dùng SVG/AppIcon hay không. */
function isIconNameSlot(
  slot: TBottomNavigationIconSlot,
): slot is import('./bottom-navigation.types').IBottomNavigationIconNameSource {
  return 'iconName' in slot;
}

interface IBottomNavigationLabelProps {
  label: string;
  isActive: boolean;
}

/** Nhãn tab vẽ bằng SVG; tab active tô gradient, tab inactive dùng màu phụ. */
function BottomNavigationLabel({
  label,
  isActive,
}: IBottomNavigationLabelProps) {
  // Gradient chỉ được khai báo khi tab đang active
  const gradId = BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.id;

  return (
    <Svg
      height={GRADIENT_LABEL_HEIGHT}
      pointerEvents="none"
      style={styles.labelSvg}
      width="100%"
    >
      {isActive ? (
        <Defs>
          <LinearGradient
            id={gradId}
            x1={BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.x1}
            x2={BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.x2}
            y1={BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.y1}
            y2={BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.y2}
          >
            <Stop
              offset="0"
              stopColor={BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.colorLeft}
            />
            <Stop
              offset="1"
              stopColor={BOTTOM_NAV_ACTIVE_LABEL_GRADIENT.colorRight}
            />
          </LinearGradient>
        </Defs>
      ) : null}
      <SvgText
        fill={isActive ? `url(#${gradId})` : BOTTOM_NAV_INACTIVE_LABEL_COLOR}
        fontFamily={BOTTOM_NAV_LABEL_STYLE.fontFamily}
        fontSize={BOTTOM_NAV_LABEL_STYLE.fontSize}
        fontWeight={BOTTOM_NAV_LABEL_STYLE.fontWeight}
        letterSpacing={BOTTOM_NAV_LABEL_STYLE.letterSpacing}
        textAnchor="middle"
        x="50%"
        y={BOTTOM_NAV_LABEL_STYLE.fontSize as number}
      >
        {label}
      </SvgText>
    </Svg>
  );
}

/** Vẽ nội dung slot icon: AppIcon (SVG) hoặc Image (PNG) kiểu cũ. */
function BottomNavigationIconSlotRenderer({
  slot,
}: {
  slot: TBottomNavigationIconSlot;
}) {
  if (isIconNameSlot(slot)) {
    return (
      <AppIcon
        accessible={false}
        name={slot.iconName}
        size={slot.size ?? DEFAULT_ICON_NAME_SIZE}
        color={slot.color}
        style={styles.iconNameView}
      />
    );
  }

  // Nhánh PNG kiểu cũ, giữ lại cho nơi còn truyền ImageSourcePropType.
  return (
    <Image
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      resizeMode="contain"
      source={slot.source}
      style={{ width: slot.width, height: slot.height }}
    />
  );
}

/** Props của một item trong thanh Bottom Navigation. */
export interface IBottomNavigationItemProps<Key extends string = string> {
  item: IBottomNavigationItemData<Key>;
  isActive: boolean;
  onPress: (key: Key) => void;
}

/** Một tab của Bottom Navigation gồm thanh chỉ báo, icon và nhãn; chạm sẽ gọi `onPress(item.key)`. */
export function BottomNavigationItem<Key extends string = string>({
  item,
  isActive,
  onPress,
}: IBottomNavigationItemProps<Key>) {
  // Chọn icon theo trạng thái active và nhãn accessibility (mặc định là label)
  const iconSlot = isActive ? item.activeIcon : item.inactiveIcon;
  const a11yLabel = item.accessibilityLabel ?? item.label;

  return (
    <Pressable
      accessibilityLabel={a11yLabel}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      onPress={() => onPress(item.key)}
      style={styles.item}
    >
      {/* Thanh chỉ báo phía trên theo prototype */}
      <View style={[styles.indicator, isActive && styles.indicatorActive]} />

      {/* Slot icon cố định 36×36: căn giữa icon và tránh lệch layout khi đổi trạng thái */}
      <View style={styles.iconSlot}>
        <BottomNavigationIconSlotRenderer slot={iconSlot} />
      </View>

      {/* Nhãn tab */}
      <BottomNavigationLabel isActive={isActive} label={item.label} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  indicator: {
    backgroundColor: 'transparent',
    borderRadius: 2,
    height: 3,
    marginBottom: 2,
    width: 20,
  },
  indicatorActive: {
    backgroundColor: semanticColors.text.accent,
  },
  iconSlot: {
    alignItems: 'center',
    height: BOTTOM_NAV_ICON_SLOT.height,
    justifyContent: 'center',
    width: BOTTOM_NAV_ICON_SLOT.width,
  },
  iconNameView: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    alignItems: 'center',
    flex: 1,
  },
  labelSvg: {
    width: '100%',
    alignSelf: 'stretch',
  },
});
