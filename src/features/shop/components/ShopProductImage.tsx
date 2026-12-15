import { semanticColors } from '@jujistu/shared/theme';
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
  readonly style?: StyleProp<ViewStyle>;
}

// Wikimedia (nơi lưu ảnh catalogue) trả 403 cho User-Agent okhttp mặc định của Android
const IMAGE_HEADERS = {
  'User-Agent': 'JujistuApp/1.0 (Android; React Native)',
};

/** Ảnh sản phẩm, hoặc icon túi mờ trên nền surface khi chưa có ảnh. */
export function ShopProductImage({
  uri,
  iconSize = 32,
  style,
}: IShopProductImageProps) {
  return (
    <View style={[styles.root, style]}>
      {uri ? (
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          source={{ uri, headers: IMAGE_HEADERS }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <AppIcon
          accessible={false}
          color={semanticColors.icon.tertiary}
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
