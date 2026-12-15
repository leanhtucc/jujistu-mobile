import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import {
  AppBottomSheet,
  AppButton,
  AppIcon,
  AppQuantityStepper,
} from '@jujistu/ui';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ShopProductImage } from './ShopProductImage';
import { formatVnd } from '../data/shop-selectors';
import type { ICart } from '../types/shop.types';

export interface IShopCartSheetProps {
  readonly visible: boolean;
  readonly cart: ICart | null;
  readonly itemCount: number;
  readonly busy: boolean;
  readonly onClose: () => void;
  readonly onChangeLine: (variantId: number, delta: number) => void;
  /** Bắt đầu đặt hàng; nút bị ẩn khi chưa nối luồng đặt hàng. */
  readonly onCheckout?: () => void;
}

/** Bottom sheet giỏ hàng: các dòng từ server, tổng tiền và nút thanh toán. */
export function ShopCartSheet({
  visible,
  cart,
  itemCount,
  busy,
  onClose,
  onChangeLine,
  onCheckout,
}: IShopCartSheetProps) {
  // Dòng hết hàng sẽ chặn thanh toán cho tới khi người dùng xoá khỏi giỏ
  const lines = cart?.lines ?? [];
  const blocked = lines.some(line => !line.available);

  return (
    <AppBottomSheet
      onClose={onClose}
      testID="shop-cart-sheet"
      title={`Giỏ hàng · ${itemCount} món`}
      visible={visible}
    >
      {cart === null || lines.length === 0 ? (
        <View style={styles.empty} testID="shop-cart-empty">
          <AppIcon
            accessible={false}
            color={semanticColors.icon.tertiary}
            name="shoppingBag"
            size={32}
          />
          <Text style={styles.emptyText}>Giỏ hàng đang trống</Text>
        </View>
      ) : (
        <View style={styles.content}>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.lines}>
            {lines.map(line => (
              <View
                key={line.variantId}
                style={[styles.line, !line.available && styles.lineOff]}
                testID={`shop-cart-line-${line.variantId}`}
              >
                <ShopProductImage
                  iconSize={20}
                  style={styles.thumb}
                  uri={line.imageUrl}
                />
                <View style={styles.lineText}>
                  <Text style={styles.lineName}>{line.productName}</Text>
                  <Text style={styles.lineMeta}>
                    {line.variantName} · {formatVnd(line.price)}
                    {line.available ? '' : ' · Hết hàng, hãy xoá khỏi giỏ'}
                  </Text>
                </View>
                <AppQuantityStepper
                  decrementDisabled={busy}
                  decrementLabel={
                    line.quantity > 1
                      ? `Giảm số lượng ${line.productName}`
                      : `Xoá ${line.productName} khỏi giỏ`
                  }
                  incrementDisabled={
                    busy || !line.available || line.quantity >= line.stock
                  }
                  incrementLabel={`Tăng số lượng ${line.productName}`}
                  onDecrement={() => onChangeLine(line.variantId, -1)}
                  onIncrement={() => onChangeLine(line.variantId, 1)}
                  size="sm"
                  testID={`shop-cart-qty-${line.variantId}`}
                  value={line.quantity}
                />
              </View>
            ))}
          </ScrollView>
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tạm tính</Text>
              <Text style={styles.totalValue}>
                {formatVnd(cart.itemsTotal)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Vận chuyển</Text>
              <Text style={styles.totalValue}>
                {formatVnd(cart.shippingFee)}
              </Text>
            </View>
            <View style={[styles.totalRow, styles.grand]}>
              <Text style={styles.grandLabel}>Tổng cộng</Text>
              <Text style={styles.grandValue} testID="shop-cart-total">
                {formatVnd(cart.total)}
              </Text>
            </View>
          </View>
          {onCheckout ? (
            <AppButton
              beltTip
              disabled={busy || blocked}
              label={`Thanh toán · ${formatVnd(cart.total)}`}
              onPress={onCheckout}
              size="lg"
            />
          ) : null}
        </View>
      )}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  lines: { maxHeight: 280 },
  line: {
    alignItems: 'center',
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
  },
  lineOff: { opacity: 0.5 },
  thumb: {
    borderRadius: 10,
    height: 56,
    width: 56,
  },
  lineText: { flex: 1, minWidth: 0 },
  lineName: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  lineMeta: { ...dsTypography.counter, color: semanticColors.text.tertiary },
  totals: { gap: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 18,
  },
  totalValue: { ...dsTypography.counter, color: semanticColors.text.primary },
  grand: { alignItems: 'baseline', paddingTop: 6 },
  grandLabel: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
  },
  grandValue: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 20,
    lineHeight: 22,
  },
  empty: { alignItems: 'center', gap: 12, paddingBottom: 8, paddingTop: 28 },
  emptyText: { ...dsTypography.body, color: semanticColors.text.secondary },
});
