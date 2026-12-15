import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppHeader } from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ORDER_STATUS_LABELS } from '../data/shop-content';
import { formatDateTime, formatVnd } from '../data/shop-selectors';
import { useShopOrders } from '../hooks/use-shop-orders';
import type { IOrder } from '../types/shop.types';

export interface IShopOrdersScreenProps {
  readonly onBack: () => void;
  readonly onOpenOrder: (code: string) => void;
}

/** Một dòng đơn trong lịch sử: mã, trạng thái, tóm tắt món đầu tiên, ngày đặt và tổng tiền. */
function OrderRow({
  order,
  onPress,
}: {
  readonly order: IOrder;
  readonly onPress: (code: string) => void;
}) {
  const label = ORDER_STATUS_LABELS[order.status];
  const first = order.items[0];
  const more = order.items.length - 1;
  return (
    <Pressable
      accessibilityLabel={`Đơn ${order.code}, ${label}, ${formatVnd(
        order.total,
      )}`}
      accessibilityRole="button"
      onPress={() => onPress(order.code)}
      style={styles.row}
      testID={`shop-order-${order.code}`}
    >
      <View style={styles.rowTop}>
        <Text style={styles.code}>{order.code}</Text>
        <Text style={styles.status}>{label}</Text>
      </View>
      {first ? (
        <Text numberOfLines={1} style={styles.summary}>
          {first.productName} · {first.variantName} × {first.quantity}
          {more > 0 ? ` và ${more} món khác` : ''}
        </Text>
      ) : null}
      <View style={styles.rowTop}>
        <Text style={styles.date}>{formatDateTime(order.createdAt)}</Text>
        <Text style={styles.total}>{formatVnd(order.total)}</Text>
      </View>
    </Pressable>
  );
}

/** Lịch sử đơn hàng của fan, mới nhất trước. */
export function ShopOrdersScreen({
  onBack,
  onOpenOrder,
}: IShopOrdersScreenProps) {
  const insets = useSafeAreaInsets();
  const orders = useShopOrders();

  // Nội dung khi danh sách rỗng: đang tải, lỗi (kèm thử lại) hoặc chưa có đơn
  let empty: React.ReactNode = null;
  if (orders.isLoading) {
    empty = (
      <ActivityIndicator
        accessibilityLabel="Đang tải đơn hàng"
        color={semanticColors.text.accent}
        testID="shop-orders-loading"
      />
    );
  } else if (orders.isError) {
    empty = (
      <View style={styles.empty} testID="shop-orders-error">
        <Text style={styles.emptyText}>Không tải được đơn hàng</Text>
        <AppButton label="Thử lại" onPress={orders.refresh} size="md" />
      </View>
    );
  } else {
    empty = (
      <Text style={styles.emptyText} testID="shop-orders-empty">
        Bạn chưa có đơn hàng nào
      </Text>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Đơn hàng"
      />
      <FlatList
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        data={orders.orders}
        keyExtractor={order => order.code}
        ListEmptyComponent={<View style={styles.emptyWrap}>{empty}</View>}
        onEndReached={orders.loadMore}
        onRefresh={orders.refresh}
        refreshing={orders.isRefreshing}
        renderItem={({ item }) => (
          <OrderRow onPress={onOpenOrder} order={item} />
        )}
        testID="shop-orders-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  list: { gap: 10, padding: spacing.gutter },
  row: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    minHeight: 44,
    padding: 16,
  },
  rowTop: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  code: { ...dsTypography.counter, color: semanticColors.text.primary },
  status: { ...dsTypography.bodyStrong, color: semanticColors.text.accent },
  summary: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 13,
  },
  date: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
  },
  total: { ...dsTypography.counter, color: semanticColors.text.primary },
  emptyWrap: { alignItems: 'center', paddingTop: 64 },
  empty: { alignItems: 'center', gap: 16 },
  emptyText: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
});
