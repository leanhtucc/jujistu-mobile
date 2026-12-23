/**
 * Màn hình "Vé của tôi" (điểm vào của route).
 * Luồng: MyTicketsScreen -> useTicketOrders -> thẻ đơn chờ trả / TicketPass / dòng hoàn tiền;
 * trả tiếp đơn đang chờ bằng TicketPaymentPanel.
 */
import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppPaymentCountdown,
} from '@jujistu/ui';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TicketPass } from '../components/TicketPass';
import { TicketPaymentPanel } from '../components/TicketPaymentPanel';
import { formatVnd } from '../data/ticket-selectors';
import { useTicketOrders } from '../hooks/use-ticket-orders';
import type { ITicketOrder } from '../types/ticket.types';

const CONTENT_MAX_WIDTH = 720;

export interface IMyTicketsScreenProps {
  readonly onBack: () => void;
  /** Mở luồng mua vé từ trạng thái chưa có vé. */
  readonly onBuyTicket?: () => void;
}

/** Tóm tắt một đơn chưa có vé dùng được: buổi, khu, ghế và số tiền. */
function OrderSummary({ order }: { readonly order: ITicketOrder }) {
  return (
    <View style={styles.summary}>
      <Text style={styles.cardTitle}>{order.session.kind}</Text>
      <Text style={styles.cardText}>
        {order.session.fullDate} · {order.session.startTime} · {order.zoneName}
      </Text>
      <Text style={styles.cardText}>
        {order.tickets.map(ticket => ticket.label).join(', ')} ·{' '}
        {formatVnd(order.total)}
      </Text>
    </View>
  );
}

/** Đơn vé của fan: đơn chờ thanh toán, vé dùng được, và đơn đang hoặc đã hoàn tiền. */
export function MyTicketsScreen({
  onBack,
  onBuyTicket,
}: IMyTicketsScreenProps) {
  const insets = useSafeAreaInsets();
  const orders = useTicketOrders();
  const [paying, setPaying] = useState<ITicketOrder | null>(null);
  const { pending, paid, refunds } = orders;
  const stopPaying = () => setPaying(null);

  let body: React.ReactNode;
  if (paying) {
    body = (
      <TicketPaymentPanel
        onClose={stopPaying}
        onPaid={stopPaying}
        order={paying}
      />
    );
  } else if (orders.isLoading) {
    body = (
      <View style={styles.empty}>
        <ActivityIndicator
          accessibilityLabel="Đang tải vé"
          color={semanticColors.text.accent}
        />
      </View>
    );
  } else if (orders.isError) {
    body = (
      <View style={styles.empty} testID="my-tickets-error">
        <Text style={styles.emptyBody}>Không tải được vé của bạn.</Text>
        <View style={styles.emptyAction}>
          <AppButton label="Thử lại" onPress={orders.refresh} />
        </View>
      </View>
    );
  } else if (!pending && paid.length === 0 && refunds.length === 0) {
    body = (
      <View style={styles.empty} testID="my-tickets-empty">
        <Text style={styles.emptyTitle}>Bạn chưa có vé nào</Text>
        <Text style={styles.emptyBody}>
          Vé điện tử sẽ xuất hiện ở đây sau khi bạn thanh toán.
        </Text>
        {onBuyTicket ? (
          <View style={styles.emptyAction}>
            <AppButton label="Mua vé" onPress={onBuyTicket} />
          </View>
        ) : null}
      </View>
    );
  } else {
    body = (
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
        refreshControl={
          <RefreshControl
            colors={[semanticColors.text.accent]}
            onRefresh={orders.refresh}
            progressBackgroundColor={semanticColors.background.surface}
            refreshing={orders.isRefreshing}
            tintColor={semanticColors.text.accent}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.column}>
          {orders.cancelError ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {orders.cancelError}
            </Text>
          ) : null}
          {pending ? (
            <AppCard
              lapel={false}
              style={styles.card}
              testID="my-tickets-pending"
            >
              <OrderSummary order={pending} />
              <AppPaymentCountdown align="left" expiresAt={pending.expiresAt} />
              <AppButton
                disabled={orders.cancelling}
                label="Thanh toán tiếp"
                onPress={() => setPaying(pending)}
              />
              <AppButton
                appearance="soft"
                label="Hủy giữ chỗ"
                loading={orders.cancelling}
                onPress={() => orders.cancel(pending.code)}
                variant="secondaryDark"
              />
            </AppCard>
          ) : null}
          {paid.map(order => (
            <TicketPass key={order.code} order={order} />
          ))}
          {refunds.map(order => (
            <AppCard
              key={order.code}
              lapel={false}
              style={styles.card}
              testID={`my-tickets-refund-${order.code}`}
            >
              <OrderSummary order={order} />
              <Text style={styles.cardText}>
                {order.status === 'REFUNDED'
                  ? 'Đã hoàn tiền'
                  : 'Đơn đã hủy, đang chờ ban tổ chức hoàn tiền'}
                {order.cancelReason ? ` · ${order.cancelReason}` : ''}
              </Text>
            </AppCard>
          ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={paying ? stopPaying : onBack}
        title={paying ? 'Thanh toán vé' : 'Vé của tôi'}
      />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: { alignItems: 'center', paddingTop: 8 },
  column: {
    gap: 24,
    maxWidth: CONTENT_MAX_WIDTH,
    paddingHorizontal: spacing.gutter,
    width: '100%',
  },
  card: { gap: 12, padding: 16 },
  summary: { gap: 4 },
  cardTitle: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  cardText: { ...dsTypography.body, color: semanticColors.text.secondary },
  error: { ...dsTypography.body, color: semanticColors.text.error },
  empty: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: { ...dsTypography.title, color: semanticColors.text.primary },
  emptyBody: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    marginTop: 8,
    textAlign: 'center',
  },
  emptyAction: { marginTop: 20, width: 160 },
});
