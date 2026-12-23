import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppPressable } from '@jujistu/ui';
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { IHomeProductHighlight } from '../data/home-content';

export interface IHomeProductsSectionProps {
  readonly products: ReadonlyArray<IHomeProductHighlight>;
  readonly onOpenShop?: () => void;
  readonly onSelectProduct?: (product: IHomeProductHighlight) => void;
}

/** Sản phẩm nổi bật từ shop; `onOpenShop` mở shop, `onSelectProduct` mở sản phẩm được chọn. */
export function HomeProductsSection({
  products,
  onOpenShop,
  onSelectProduct,
}: IHomeProductsSectionProps) {
  const vnd = (n: number) => n.toLocaleString('vi-VN') + 'đ';

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Từ Shop</Text>
        <AppPressable
          accessibilityLabel="Xem tất cả sản phẩm"
          accessibilityRole="button"
          onPress={onOpenShop}
        >
          <Text style={styles.seeAllText}>XEM TẤT CẢ</Text>
        </AppPressable>
      </View>

      {/* Danh sách sản phẩm cuộn ngang */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {products.map(product => {
          // Phân loại tag để chọn kiểu badge: giảm giá (bắt đầu bằng "-"), "MỚI" hoặc trung tính
          const isDiscount = product.tag?.startsWith('-');
          const isNew = product.tag === 'MỚI';

          return (
            <AppPressable
              accessibilityLabel={[
                product.name,
                vnd(product.price),
                ...(product.originalPrice
                  ? [`giá gốc ${vnd(product.originalPrice)}`]
                  : []),
              ].join(', ')}
              accessibilityRole="button"
              key={product.id}
              onPress={() => onSelectProduct?.(product)}
              style={({ pressed }) => [
                styles.productCard,
                pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
              ]}
            >
              <View style={styles.imageContainer}>
                <Image
                  resizeMode="cover"
                  source={product.image}
                  style={styles.productImage}
                />
                {product.tag ? (
                  <View
                    style={[
                      styles.tagBadge,
                      isDiscount
                        ? styles.tagDiscount
                        : isNew
                        ? styles.tagNew
                        : styles.tagNeutral,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tagText,
                        isDiscount && styles.tagDiscountText,
                      ]}
                    >
                      {product.tag}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.infoContainer}>
                <Text numberOfLines={2} style={styles.productName}>
                  {product.name}
                </Text>
                <View style={styles.priceRow}>
                  <Text style={styles.productPrice}>{vnd(product.price)}</Text>
                  {product.originalPrice ? (
                    <Text style={styles.originalPrice}>
                      {vnd(product.originalPrice)}
                    </Text>
                  ) : null}
                </View>
              </View>
            </AppPressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  seeAllText: {
    color: semanticColors.text.accent,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 11,
    letterSpacing: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 10,
  },
  productCard: {
    width: 138,
    gap: 6,
  },
  imageContainer: {
    height: 124,
    borderRadius: 12,
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    overflow: 'hidden',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  tagBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagDiscount: {
    backgroundColor: semanticColors.background.overlay,
    borderWidth: 1,
    borderColor: semanticColors.border.strong,
  },
  tagDiscountText: {
    color: semanticColors.text.highlight,
  },
  tagNew: {
    backgroundColor: semanticColors.action.primary,
  },
  tagNeutral: {
    backgroundColor: semanticColors.background.overlay,
    borderWidth: 0.5,
    borderColor: semanticColors.border.strong,
  },
  tagText: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  infoContainer: {
    gap: 4,
  },
  productName: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 13,
    lineHeight: 17,
  },
  priceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 6,
  },
  originalPrice: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.regular,
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  productPrice: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
