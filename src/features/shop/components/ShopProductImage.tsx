import { semanticColors } from '@jujistu/shared/theme';
import { remoteImage } from '@jujistu/shared/utils/remote-image';
import { AppIcon } from '@jujistu/ui';
import React from 'react';
import {
  Image,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export interface IShopProductImageProps {
  /** URL ảnh; backend chưa có upload ảnh nên giá trị này thường là null. */
  readonly uri: string | null;
  readonly iconSize?: number;
  /** Màu icon khi chưa có ảnh; mặc định cho nền tối. */
  readonly iconColor?: string;
  readonly style?: StyleProp<ViewStyle>;
}

/** Ảnh sản phẩm, hoặc icon túi mờ trên nền surface khi chưa có ảnh. */
export function ShopProductImage({
  uri,
  iconSize = 32,
  iconColor = semanticColors.icon.tertiary,
  style,
}: IShopProductImageProps) {
  return (
    <View style={[styles.root, style]}>
      {uri ? (
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          source={remoteImage(uri)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <AppIcon
          accessible={false}
          color={iconColor}
          name="shoppingBag"
          size={iconSize}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surfaceSubtle,
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
