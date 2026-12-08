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

export interface ShopProductImageProps {
  /** Photo URL; the backend has no image upload yet, so this is often null. */
  readonly uri: string | null;
  readonly iconSize?: number;
  readonly style?: StyleProp<ViewStyle>;
}

// Wikimedia (where the catalogue photos live) answers 403 to Android's default okhttp User-Agent.
const IMAGE_HEADERS = {
  'User-Agent': 'JujistuApp/1.0 (Android; React Native)',
};

/** Product photo, or a quiet bag icon on a surface when there is no photo. */
export function ShopProductImage({
  uri,
  iconSize = 32,
  style,
}: ShopProductImageProps) {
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
