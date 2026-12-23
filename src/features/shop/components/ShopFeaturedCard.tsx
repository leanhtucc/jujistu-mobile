import { dsTypography, radius, semanticColors } from '@jujistu/shared/theme';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ShopProductImage } from './ShopProductImage';
import { formatVnd } from '../data/shop-selectors';
import type { IProduct } from '../types/shop.types';

export interface IShopFeaturedCardProps {
  readonly product: IProduct;
  readonly onPress: (product: IProduct) => void;
}

/** Thẻ sản phẩm nổi bật (HOT) trên nền gi-cotton, bề mặt sáng duy nhất của app. */
export function ShopFeaturedCard({ product, onPress }: IShopFeaturedCardProps) {
  return (
    <Pressable
      accessibilityLabel={`Nổi bật: ${product.name}, ${formatVnd(
        product.price,
      )}`}
      accessibilityRole="button"
      onPress={() => onPress(product)}
      style={styles.root}
      testID="shop-featured"
    >
      <View style={styles.body}>
        <View>
          <Text style={styles.overline}>SẢN PHẨM HOT</Text>
          <Text style={styles.name}>{product.name}</Text>
          <Text numberOfLines={2} style={styles.caption}>
            {product.subtitle}
          </Text>
        </View>
        <View style={styles.prices}>
          <Text style={styles.price}>{formatVnd(product.price)}</Text>
          {product.oldPrice ? (
            <Text style={styles.oldPrice}>{formatVnd(product.oldPrice)}</Text>
          ) : null}
        </View>
      </View>
      <ShopProductImage
        iconColor={semanticColors.icon.inverse}
        iconSize={32}
        style={styles.photo}
        uri={product.imageUrl}
      />
      <View style={styles.tape}>
        <Text style={styles.tapeText}>NỔI BẬT</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: semanticColors.background.gi,
    borderRadius: radius.card,
    flexDirection: 'row',
    minHeight: 190,
    overflow: 'hidden',
  },
  body: {
    flex: 1,
    gap: 12,
    justifyContent: 'space-between',
    paddingBottom: 18,
    paddingLeft: 18,
    paddingRight: 8,
    paddingTop: 20,
  },
  overline: { ...dsTypography.overline, color: semanticColors.action.primary },
  name: {
    ...dsTypography.title,
    color: semanticColors.text.inverse,
    marginTop: 6,
  },
  caption: {
    ...dsTypography.body,
    color: semanticColors.text.inverseMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  prices: {
    alignItems: 'baseline',
    columnGap: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  price: {
    ...dsTypography.counter,
    color: semanticColors.text.inverse,
    fontSize: 18,
    lineHeight: 20,
  },
  oldPrice: {
    ...dsTypography.counter,
    color: semanticColors.text.inverseMuted,
    textDecorationLine: 'line-through',
  },
  photo: { backgroundColor: semanticColors.background.giDeep, width: 128 },
  tape: {
    backgroundColor: semanticColors.brand.yellow,
    right: 14,
    paddingHorizontal: 8,
    paddingVertical: 3,
    position: 'absolute',
    top: -1,
    transform: [{ rotate: '-2deg' }],
  },
  tapeText: { ...dsTypography.overline, color: semanticColors.text.inverse },
});
