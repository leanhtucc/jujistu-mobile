import { dsTypography, radius, semanticColors } from '@jujistu/shared/theme';
import {
  AppBottomSheet,
  AppButton,
  AppChip,
  AppQuantityStepper,
} from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ShopProductImage } from './ShopProductImage';
import { MAX_LINE_QUANTITY } from '../data/shop-content';
import { formatVnd } from '../data/shop-selectors';
import type { IProductSheetState } from '../hooks/use-shop';

export interface IShopProductSheetProps {
  readonly sheet: IProductSheetState | null;
  readonly onClose: () => void;
  readonly onSelectVariant: (variantId: number) => void;
  readonly onChangeQuantity: (delta: number) => void;
  readonly onAdd: () => void;
}

/** Bottom sheet chọn biến thể và số lượng trước khi thêm vào giỏ; ẩn khi `sheet` là null. */
export function ShopProductSheet({
  sheet,
  onClose,
  onSelectVariant,
  onChangeQuantity,
  onAdd,
}: IShopProductSheetProps) {
  // Số lượng tối đa bị chặn bởi giới hạn dòng giỏ và tồn kho của biến thể
  const maxQuantity = Math.min(MAX_LINE_QUANTITY, sheet?.variant?.stock ?? 1);

  return (
    <AppBottomSheet
      onClose={onClose}
      testID="shop-product-sheet"
      title={sheet?.product.name}
      visible={sheet !== null}
    >
      {sheet ? (
        <View style={styles.content}>
          <ShopProductImage
            iconSize={40}
            style={styles.image}
            uri={sheet.product.imageUrl}
          />
          <View style={styles.priceRow}>
            <Text style={styles.subtitle}>{sheet.product.subtitle}</Text>
            <Text style={styles.price}>
              {formatVnd(sheet.variant?.price ?? sheet.product.price)}
            </Text>
          </View>
          <View style={styles.group}>
            <Text style={styles.groupLabel}>
              {`CHỌN ${(sheet.product.optionLabel || 'loại').toUpperCase()}`}
            </Text>
            <View style={styles.sizes}>
              {sheet.product.variants.map(variant => (
                <AppChip
                  key={variant.id}
                  label={
                    variant.inStock
                      ? variant.name
                      : `${variant.name} · Hết hàng`
                  }
                  onPress={
                    variant.inStock
                      ? () => onSelectVariant(variant.id)
                      : undefined
                  }
                  selected={variant.id === sheet.variant?.id}
                  testID={`shop-variant-${variant.id}`}
                />
              ))}
            </View>
          </View>
          <View style={styles.quantityRow}>
            <Text style={styles.groupLabel}>SỐ LƯỢNG</Text>
            <AppQuantityStepper
              decrementDisabled={sheet.quantity <= 1}
              decrementLabel="Giảm số lượng"
              incrementDisabled={sheet.quantity >= maxQuantity}
              incrementLabel="Tăng số lượng"
              onDecrement={() => onChangeQuantity(-1)}
              onIncrement={() => onChangeQuantity(1)}
              testID="shop-sheet-quantity"
              value={sheet.quantity}
            />
          </View>
          <AppButton
            beltTip
            disabled={!sheet.variant?.inStock}
            icon="shoppingBag"
            iconPosition="trailing"
            label={`Thêm vào giỏ · ${formatVnd(sheet.total)}`}
            onPress={onAdd}
            size="lg"
          />
        </View>
      ) : null}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  image: {
    backgroundColor: semanticColors.background.surfaceSubtle,
    borderColor: semanticColors.border.subtle,
    borderRadius: radius.md + 4,
    borderWidth: 1,
    height: 150,
  },
  priceRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  subtitle: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  price: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 18,
    lineHeight: 20,
  },
  group: { gap: 8 },
  groupLabel: { ...dsTypography.overline, color: semanticColors.text.tertiary },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quantityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
