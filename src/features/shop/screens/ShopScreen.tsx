import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import {
  AppChip,
  AppHeader,
  AppIcon,
  AppIconButton,
  AppInputField,
  AppToast,
} from '@jujistu/ui';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShopCartSheet } from '../components/ShopCartSheet';
import { ShopFeaturedCard } from '../components/ShopFeaturedCard';
import { ShopProductCard } from '../components/ShopProductCard';
import { ShopProductSheet } from '../components/ShopProductSheet';
import { chunk } from '../data/shop-selectors';
import { useShop } from '../hooks/use-shop';

// Bề rộng tối đa của cột nội dung trên màn hình rộng
const CONTENT_MAX_WIDTH = 720;

export interface IShopScreenProps {
  readonly onBack?: () => void;
  /** Bắt đầu đặt hàng cho giỏ hiện tại (thông tin giao hàng và thanh toán). */
  readonly onCheckout?: () => void;
  /** Mở lịch sử đơn hàng. */
  readonly onOpenOrders?: () => void;
}

/**
 * Màn shop: tìm kiếm, lọc theo tag, thẻ nổi bật, lưới sản phẩm cùng sheet sản phẩm và sheet giỏ hàng.
 * Toàn bộ state do useShop điều khiển.
 */
export function ShopScreen({
  onOpenOrders,
  onBack,
  onCheckout,
}: IShopScreenProps) {
  const insets = useSafeAreaInsets();
  const shop = useShop();

  // Icon giỏ hàng nảy lên mỗi khi số món tăng
  const cartScale = useRef(new Animated.Value(1)).current;
  const prevCount = useRef(shop.cartCount);

  useEffect(() => {
    if (shop.cartCount > prevCount.current) {
      Animated.sequence([
        Animated.timing(cartScale, {
          duration: 90,
          toValue: 1.25,
          useNativeDriver: true,
        }),
        Animated.spring(cartScale, {
          bounciness: 14,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevCount.current = shop.cartCount;
  }, [cartScale, shop.cartCount]);

  // Chia sản phẩm thành từng hàng 2 cột cho lưới
  const rows = chunk(shop.products, 2);
  // Làm nổi bật sản phẩm HOT đầu tiên, chỉ khi chưa lọc hay tìm kiếm
  const featured =
    shop.tag === 'ALL' && shop.query.trim() === ''
      ? shop.products.find(product => product.tag === 'HOT')
      : undefined;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {onBack ? (
        <AppHeader
          backAccessibilityLabel="Quay lại"
          onBackPress={onBack}
          title="Shop"
        />
      ) : null}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="shop-scroll"
      >
        <View style={styles.column}>
          <View style={[styles.gutter, styles.titleRow]}>
            <View style={styles.titleBlock}>
              <Text style={styles.overline}>ĐỒ THI ĐẤU · VÉ · PHỤ KIỆN</Text>
              <Text accessibilityRole="header" style={styles.title}>
                Shop
              </Text>
            </View>
            {onOpenOrders ? (
              <AppIconButton
                shape="pill"
                accessibilityLabel="Đơn hàng của tôi"
                appearance="soft"
                icon="clock"
                onPress={onOpenOrders}
                variant="secondaryDark"
              />
            ) : null}
            <Animated.View style={{ transform: [{ scale: cartScale }] }}>
              <AppIconButton
                shape="pill"
                accessibilityLabel={`Giỏ hàng, ${shop.cartCount} món`}
                appearance="soft"
                icon="shoppingBag"
                onPress={shop.openCart}
                variant="secondaryDark"
              />
              {shop.cartCount > 0 ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={styles.badge}
                  testID="shop-cart-badge"
                >
                  <Text style={styles.badgeText}>{shop.cartCount}</Text>
                </View>
              ) : null}
            </Animated.View>
          </View>

          <View style={styles.gutter}>
            <AppInputField
              accessibilityLabel="Tìm sản phẩm"
              autoCapitalize="none"
              leadingIcon="search"
              onChangeText={shop.setQuery}
              placeholder="Tìm gi, rashguard, đai…"
              size="md"
              value={shop.query}
            />
          </View>

          {featured ? (
            <View style={styles.gutter}>
              <ShopFeaturedCard onPress={shop.openProduct} product={featured} />
            </View>
          ) : null}

          <ScrollView
            contentContainerStyle={styles.chips}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
          >
            {shop.tags.map(item => (
              <AppChip
                key={item.key}
                label={item.label}
                onPress={() => shop.selectTag(item.key)}
                selected={item.key === shop.tag}
                testID={`shop-tag-${item.key}`}
              />
            ))}
          </ScrollView>

          {/* Theo thứ tự: đang tải, lỗi, có sản phẩm (lưới), rỗng */}
          {shop.isLoading ? (
            <View style={styles.gutter}>
              <ActivityIndicator
                accessibilityLabel="Đang tải sản phẩm"
                color={semanticColors.text.accent}
                testID="shop-loading"
              />
            </View>
          ) : shop.isError ? (
            <View style={styles.gutter}>
              <View style={styles.empty} testID="shop-error">
                <Text style={styles.emptyText}>Không tải được sản phẩm</Text>
                <Text
                  accessibilityRole="button"
                  onPress={shop.reload}
                  style={styles.clear}
                >
                  Thử lại
                </Text>
              </View>
            </View>
          ) : shop.products.length > 0 ? (
            <View style={[styles.gutter, styles.grid]}>
              {rows.map(row => (
                <View key={row[0].id} style={styles.gridRow}>
                  {row.map(product => (
                    <ShopProductCard
                      key={product.id}
                      onPress={shop.openProduct}
                      onQuickAdd={shop.quickAdd}
                      product={product}
                    />
                  ))}
                  {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.gutter}>
              <View style={styles.empty} testID="shop-empty">
                <AppIcon
                  accessible={false}
                  color={semanticColors.icon.tertiary}
                  name="search"
                  size={30}
                />
                <Text style={styles.emptyText}>
                  {shop.query.trim() === ''
                    ? 'Chưa có sản phẩm nào'
                    : `Không tìm thấy sản phẩm cho "${shop.query}"`}
                </Text>
                {shop.query.trim() === '' ? null : (
                  <Text
                    accessibilityRole="button"
                    onPress={shop.clearQuery}
                    style={styles.clear}
                  >
                    Xoá tìm kiếm
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sheet sản phẩm và sheet giỏ; bấm thanh toán thì đóng sheet giỏ rồi mới gọi onCheckout */}
      <ShopProductSheet
        onAdd={shop.addFromSheet}
        onChangeQuantity={shop.changeQuantity}
        onClose={shop.closeSheet}
        onSelectVariant={shop.selectVariant}
        sheet={shop.sheet}
      />
      <ShopCartSheet
        busy={shop.isCartUpdating}
        cart={shop.cart}
        itemCount={shop.cartCount}
        onChangeLine={shop.changeCartLine}
        onCheckout={
          onCheckout
            ? () => {
                shop.closeCart();
                onCheckout();
              }
            : undefined
        }
        onClose={shop.closeCart}
        visible={shop.cartOpen}
      />

      {shop.toast ? (
        <View pointerEvents="none" style={styles.toast} testID="shop-toast">
          <AppToast
            message={shop.toast}
            status="neutral"
            styleVariant="style2"
            visible
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: { alignItems: 'center', paddingBottom: 24, paddingTop: 10 },
  column: { gap: 20, maxWidth: CONTENT_MAX_WIDTH, width: '100%' },
  gutter: { paddingHorizontal: spacing.gutter },
  titleRow: { alignItems: 'flex-end', flexDirection: 'row', gap: 8 },
  titleBlock: { flex: 1, minWidth: 0 },
  overline: {
    ...dsTypography.overline,
    color: semanticColors.text.accent,
    marginBottom: 6,
  },
  title: { ...dsTypography.display, color: semanticColors.text.primary },
  badge: {
    alignItems: 'center',
    backgroundColor: semanticColors.action.primary,
    borderRadius: 9,
    height: 18,
    justifyContent: 'center',
    minWidth: 18,
    paddingHorizontal: 5,
    position: 'absolute',
    right: -2,
    top: -2,
  },
  badgeText: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 11,
    lineHeight: 13,
  },
  chipScroll: { flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: spacing.gutter, paddingVertical: 2 },
  grid: { gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  gridSpacer: { flex: 1 },
  empty: {
    alignItems: 'center',
    borderColor: semanticColors.border.default,
    borderRadius: 12,
    borderStyle: 'dashed',
    borderWidth: 1,
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  emptyText: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  clear: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.accent,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlignVertical: 'center',
  },
  toast: {
    bottom: 16,
    left: spacing.gutter,
    position: 'absolute',
    right: spacing.gutter,
  },
});
