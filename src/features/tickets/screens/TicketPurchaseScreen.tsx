/**
 * Màn hình mua vé (điểm vào của route).
 * Luồng: TicketPurchaseScreen -> useTicketPurchase -> TicketSessionPicker / TicketSeatMap /
 * TicketZonePanel / TicketConfirmSheet -> TicketPaymentPanel -> TicketPass.
 * Chỉ lo layout; state mua vé nằm ở hook, điều hướng đi ra qua các callback `on*`.
 */
import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppHeader, AppToast } from '@jujistu/ui';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TicketConfirmSheet } from '../components/TicketConfirmSheet';
import { TicketPass } from '../components/TicketPass';
import { TicketPaymentPanel } from '../components/TicketPaymentPanel';
import { TicketSeatMap } from '../components/TicketSeatMap';
import { TicketSessionPicker } from '../components/TicketSessionPicker';
import { TicketZonePanel } from '../components/TicketZonePanel';
import { useTicketPurchase } from '../hooks/use-ticket-purchase';
import type { ITicketOrder, TZoneId } from '../types/ticket.types';

const CONTENT_MAX_WIDTH = 720;

export interface ITicketPurchaseScreenProps {
  /** Buổi chọn sẵn khi mở từ thẻ vé ở Trang chủ. */
  readonly initialSessionId?: number;
  /** Khán đài chọn sẵn khi mở luồng. */
  readonly initialZone?: TZoneId;
  readonly onBack: () => void;
  readonly onOpenMyTickets?: () => void;
  /** Rời luồng mua sau khi vé đã được phát hành. */
  readonly onGoHome?: () => void;
}

/** Màn hình mua vé: chọn chỗ, giữ chỗ, thanh toán SePay, rồi hiện vé. */
export function TicketPurchaseScreen({
  initialSessionId,
  initialZone,
  onBack,
  onOpenMyTickets,
  onGoHome,
}: ITicketPurchaseScreenProps) {
  const insets = useSafeAreaInsets();
  const purchase = useTicketPurchase({ initialSessionId, initialZone });
  const [paidOrder, setPaidOrder] = useState<ITicketOrder | null>(null);
  const { picker, order } = purchase;
  const footerPad = { paddingBottom: insets.bottom + 16 };

  let title = 'Mua vé';
  let body: React.ReactNode;
  if (paidOrder) {
    title = 'Vé của bạn';
    body = (
      <>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.column, styles.gutter]}>
            <TicketPass order={paidOrder} />
          </View>
        </ScrollView>
        <View style={[styles.footer, footerPad]}>
          <AppButton
            icon="house"
            iconPosition="trailing"
            label="Về trang chủ"
            onPress={() => onGoHome?.()}
            size="lg"
          />
        </View>
      </>
    );
  } else if (order) {
    title = 'Thanh toán vé';
    body = (
      <TicketPaymentPanel
        onClose={purchase.clearOrder}
        onPaid={setPaidOrder}
        order={order}
      />
    );
  } else if (!picker) {
    let message = 'Hiện chưa có buổi nào mở bán vé.';
    if (purchase.isError) {
      message = 'Không tải được thông tin vé.';
    }
    body = (
      <View style={styles.center} testID="ticket-empty">
        {purchase.isLoading ? (
          <ActivityIndicator
            accessibilityLabel="Đang tải thông tin vé"
            color={semanticColors.text.accent}
          />
        ) : (
          <>
            <Text style={styles.message}>{message}</Text>
            <AppButton label="Tải lại" onPress={purchase.reload} size="md" />
          </>
        )}
      </View>
    );
  } else {
    body = (
      <>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          testID="ticket-scroll"
        >
          <View style={styles.column}>
            <View style={styles.gutter}>
              <Text style={styles.overline}>
                {picker.session.venue.toUpperCase()}
              </Text>
              <Text accessibilityRole="header" style={styles.title}>
                {picker.session.eventName}
              </Text>
              <Text style={styles.from}>Từ {picker.priceFromLabel} / vé</Text>
            </View>

            <View style={styles.gutter}>
              <TicketSessionPicker
                activeId={picker.session.id}
                onSelect={purchase.selectSession}
                sessions={picker.sessions}
              />
            </View>

            <View style={[styles.gutter, styles.section]}>
              <Text style={styles.sectionTitle}>Sơ đồ khán đài</Text>
              <TicketSeatMap
                onSelectZone={purchase.selectZone}
                zones={picker.zones}
              />
            </View>

            <View style={styles.gutter}>
              <TicketZonePanel
                maxQuantity={picker.maxQuantity}
                onChangeQuantity={purchase.changeGeneralQuantity}
                onToggleSeat={purchase.toggleSeat}
                quantity={picker.quantity}
                seatRows={picker.seatRows}
                zone={picker.zone}
              />
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, footerPad]} testID="ticket-footer">
          <View style={styles.summary}>
            <Text numberOfLines={1} style={styles.summaryLeft}>
              {picker.summaryLeft}
            </Text>
            <Text style={styles.summaryRight}>{picker.summaryRight}</Text>
          </View>
          <AppButton
            beltTip
            disabled={!picker.canContinue}
            label={picker.continueLabel}
            onPress={purchase.openConfirm}
            size="lg"
          />
        </View>

        <TicketConfirmSheet
          error={purchase.placeError}
          onClose={purchase.closeConfirm}
          onOpenMyTickets={
            purchase.hasPendingOrder && onOpenMyTickets
              ? () => {
                  purchase.closeConfirm();
                  onOpenMyTickets();
                }
              : undefined
          }
          onPlaceOrder={purchase.placeOrder}
          placing={purchase.placing}
          rows={picker.summaryRows}
          total={picker.totalLabel}
          visible={purchase.confirmOpen}
        />
      </>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title={title}
        trailingAction={
          !order && onOpenMyTickets
            ? {
                icon: 'ticket',
                onPress: onOpenMyTickets,
                accessibilityLabel: 'Vé của tôi',
              }
            : undefined
        }
      />
      {body}
      {purchase.notice ? (
        <View pointerEvents="none" style={styles.toast} testID="ticket-notice">
          <AppToast
            message={purchase.notice}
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
  center: {
    alignItems: 'center',
    flex: 1,
    gap: 16,
    justifyContent: 'center',
    padding: 24,
  },
  message: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  content: { alignItems: 'center', paddingBottom: 24, paddingTop: 6 },
  column: { gap: 24, maxWidth: CONTENT_MAX_WIDTH, width: '100%' },
  gutter: { paddingHorizontal: spacing.gutter },
  overline: { ...dsTypography.overline, color: semanticColors.text.highlight },
  title: {
    ...dsTypography.title,
    color: semanticColors.text.primary,
    marginTop: 6,
  },
  from: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  section: { gap: 12 },
  sectionTitle: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
  },
  footer: {
    backgroundColor: semanticColors.background.canvas,
    gap: 10,
    paddingHorizontal: spacing.gutter,
    paddingTop: 12,
  },
  summary: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  summaryLeft: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  summaryRight: { ...dsTypography.counter, color: semanticColors.text.primary },
  toast: {
    bottom: 120,
    left: spacing.gutter,
    position: 'absolute',
    right: spacing.gutter,
  },
});
