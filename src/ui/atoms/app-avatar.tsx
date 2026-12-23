import React from 'react';
import {
  Image,
  type ImageSourcePropType,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { dsTypography, semanticColors } from '@jujistu/shared/theme';

import { AppBeltBar, type TBeltRank } from './app-belt-bar';

export interface IAvatarProps {
  readonly name: string;
  readonly source?: ImageSourcePropType;
  readonly size?: number;
  /** Khi có giá trị, vẽ thêm dải đai bên dưới avatar. */
  readonly belt?: TBeltRank;
  readonly degrees?: number;
  readonly testID?: string;
}

/** Lấy chữ cái đầu của họ và tên (từ đầu + từ cuối), viết hoa; tên rỗng trả về chuỗi rỗng. */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '';
  }
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}

/** Avatar tròn: hiển thị ảnh nếu có `source`, ngược lại hiển thị chữ cái đầu; có thể kèm dải đai. */
export function AppAvatar({
  name,
  source,
  size = 48,
  belt,
  degrees = 0,
  testID = 'app-avatar',
}: IAvatarProps) {
  // Khung tròn chứa ảnh hoặc chữ cái đầu, dải đai (nếu có) nằm ngay bên dưới
  return (
    <View
      accessibilityLabel={name}
      accessibilityRole="image"
      style={[styles.root, { width: size }]}
      testID={testID}
    >
      <View
        style={[
          styles.frame,
          { width: size, height: size, borderRadius: size / 2 },
        ]}
      >
        {source ? (
          <Image source={source} style={styles.image} />
        ) : (
          <Text
            style={[
              styles.initials,
              // Chiều cao dòng phải theo cỡ chữ, nếu không avatar lớn bị cắt chữ
              { fontSize: size * 0.34, lineHeight: size * 0.46 },
            ]}
          >
            {initialsOf(name)}
          </Text>
        )}
      </View>
      {belt ? (
        <AppBeltBar
          belt={belt}
          degrees={degrees}
          height={6}
          style={styles.belt}
          width={size * 0.7}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  frame: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surfaceElevated,
    borderColor: semanticColors.border.default,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { height: '100%', width: '100%' },
  initials: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.secondary,
  },
  belt: { marginTop: 4 },
});
