import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppHeader } from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ORDER_STATUS_LABELS } from '../data/shop-content';
import { formatDateTime, formatVnd } from '../data/shop-selectors';
import { useShopOrder } from '../hooks/use-shop-orders';
import { PendingCountdown } from './PendingCountdown';

export interface IShopOrderDetailScreenProps {
  readonly code: string;
  readonly onBack: () => void;
  /** Mở thanh toán cho đơn chưa trả này. */
  readonly onPay: (code: string) => void;
  /** Mua lại: quay về shop. */
  readonly onShop: () => void;
}

/** Chi tiết một đơn: trạng thái, sản phẩm, tổng tiền, giao hàng và các thao tác mà trạng thái cho phép. */
export function ShopOrderDetailScreen({
  code,
  onBack,
  onPay,
  onShop,
}: IShopOrderDetailScreenProps) {
  const insets = useSafeAreaInsets();
  // Dữ liệu đơn và các thao tác huỷ/xác nhận do hook cung cấp
  const view = useShopOrder(code);
  const { order } = view;
  const bottomPad = { paddingBottom: Math.max(insets.bottom, 16) };

  // Chưa có đơn thì hiện lỗi (kèm thử lại) hoặc loading; có đơn thì hiện chi tiết
  let body: React.ReactNode;
  if (!order) {
    body = (
      <View style={styles.center}>
        {view.isError ? (
          <>
            <Text style={styles.note}>Không tải được đơn hàng</Text>
            <AppButton label="Thử lại" onPress={view.reload} size="md" />
          </>
        ) : (
          <ActivityIndicator
            accessibilityLabel="Đang tải đơn hàng"
            color={semanticColors.text.accent}
          />
        )}
      </View>
    );
  } else {
    const { status } = order;
    body = (
      <>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          testID="shop-order-detail"
        >
          <View style={styles.card}>
            <Text style={styles.overline}>Mã đơn</Text>
            <Text selectable style={styles.code}>
              {order.code}
            </Text>
            <Text style={styles.status}>{ORDER_STATUS_LABELS[status]}</Text>
            {status === 'PENDING_PAYMENT' ? (
              <PendingCountdown align="left" expiresAt={order.expiresAt} />
            ) : null}
            {status === 'SHIPPING' && order.shippingNote ? (
              <Text style={styles.note}>Mã vận đơn: {order.shippingNote}</Text>
            ) : null}
            {order.cancelReason &&
            (status === 'CANCELLED' || status === 'REFUND_PENDING') ? (
              <Text style={styles.note}>{order.cancelReason}</Text>
            ) : null}
            <Text style={styles.note}>
              Đặt lúc {formatDateTime(order.createdAt)}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.overline}>Sản phẩm</Text>
            {order.items.map(item => (
              <View key={item.variantId} style={styles.row}>
                <Text style={styles.label}>
                  {item.productName} · {item.variantName} × {item.quantity}
                </Text>
                <Text style={styles.value}>{formatVnd(item.lineTotal)}</Text>
              </View>
            ))}
            <View style={styles.row}>
              <Text style={styles.label}>Vận chuyển</Text>
              <Text style={styles.value}>{formatVnd(order.shippingFee)}</Text>
            </View>
            <View style={[styles.row, styles.totalRow]}>
              <Text style={styles.totalLabel}>Tổng cộng</Text>
              <Text style={styles.total}>{formatVnd(order.total)}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.overline}>Giao tới</Text>
            <Text style={styles.strong}>{order.delivery.fullName}</Text>
            <Text style={styles.label}>{order.delivery.phone}</Text>
            <Text style={styles.label}>{order.delivery.address}</Text>
            {order.delivery.note ? (
              <Text style={styles.note}>Ghi chú: {order.delivery.note}</Text>
            ) : null}
          </View>

          {view.error ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {view.error}
            </Text>
          ) : null}
        </ScrollView>

        {/* Thanh nút ở đáy chỉ hiện với trạng thái có thao tác: thanh toán/huỷ, đã nhận hàng, mua lại */}
        {status === 'PENDING_PAYMENT' ||
        status === 'DELIVERED' ||
        status === 'CANCELLED' ||
        status === 'COMPLETED' ? (
          <View style={[styles.footer, bottomPad]}>
            {status === 'PENDING_PAYMENT' ? (
              <>
                <AppButton
                  disabled={view.busy}
                  label="Thanh toán"
                  onPress={() => onPay(order.code)}
                  size="lg"
                />
                <AppButton
                  appearance="soft"
                  disabled={view.busy}
                  label="Hủy đơn"
                  loading={view.busy}
                  onPress={view.cancel}
                  size="lg"
                  variant="secondaryDark"
                />
              </>
            ) : null}
            {status === 'DELIVERED' ? (
              <AppButton
                label="Đã nhận hàng"
                loading={view.busy}
                onPress={view.complete}
                size="lg"
              />
            ) : null}
            {status === 'CANCELLED' || status === 'COMPLETED' ? (
              <AppButton label="Mua lại" onPress={onShop} size="lg" />
            ) : null}
          </View>
        ) : null}
      </>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Chi tiết đơn"
      />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  center: { alignItems: 'center', flex: 1, gap: 16, justifyContent: 'center' },
  content: { gap: 12, padding: spacing.gutter },
  card: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  overline: { ...dsTypography.overline, color: semanticColors.text.tertiary },
  code: { ...dsTypography.counter, color: semanticColors.text.primary },
  status: { ...dsTypography.bodyStrong, color: semanticColors.text.accent },
  note: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 13,
  },
  strong: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  row: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  label: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    fontSize: 13,
  },
  value: { ...dsTypography.counter, color: semanticColors.text.primary },
  totalRow: {
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  totalLabel: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
  },
  total: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 20,
    lineHeight: 22,
  },
  error: { ...dsTypography.body, color: semanticColors.status.error },
  footer: {
    borderTopColor: semanticColors.border.subtle,
    borderTopWidth: 1,
    gap: 10,
    paddingHorizontal: spacing.gutter,
    paddingTop: 12,
  },
});
