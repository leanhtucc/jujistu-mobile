/**
 * Bước thanh toán của một đơn vé: trang SePay trong WebView, chờ xác nhận, rồi kết quả.
 * Luồng: TicketPurchaseScreen / MyTicketsScreen -> TicketPaymentPanel -> useTicketPayment.
 */
import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppPaymentCountdown } from '@jujistu/ui';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { useTicketPayment } from '../hooks/use-ticket-payment';
import type { ITicketOrder } from '../types/ticket.types';

export interface ITicketPaymentPanelProps {
  readonly order: ITicketOrder;
  readonly onPaid: (order: ITicketOrder) => void;
  /** Rời bước thanh toán khi đơn đã hủy, hết hạn hoặc chuyển sang hoàn tiền. */
  readonly onClose: () => void;
}

/** Tiêu đề và ghi chú cho đơn chưa thanh toán xong. */
function resultCopy(order: ITicketOrder): readonly [string, string] {
  if (order.status === 'PENDING_PAYMENT') {
    return [
      'Chưa nhận được thanh toán',
      'Nếu bạn đã chuyển tiền, vé sẽ xuất hiện trong "Vé của tôi" sau ít phút. Chỗ của bạn vẫn được giữ tới hết giờ.',
    ];
  }
  if (order.status === 'CANCELLED') {
    return [
      'Đơn vé đã hủy',
      order.cancelReason ?? 'Đơn đã bị hủy hoặc hết hạn thanh toán.',
    ];
  }
  return [
    'Đơn vé chờ hoàn tiền',
    'Tiền về sau khi chỗ đã hết hạn giữ nên vé không phát hành được. Ban tổ chức sẽ hoàn tiền cho bạn.',
  ];
}

/** Khối trạng thái căn giữa, nút hành động ghim phía dưới. */
function Status({
  title,
  note,
  spinning,
  testID,
  children,
}: {
  readonly title: string;
  readonly note: string;
  readonly spinning?: boolean;
  readonly testID: string;
  readonly children?: React.ReactNode;
}) {
  return (
    <View
      accessibilityLiveRegion="polite"
      style={styles.status}
      testID={testID}
    >
      {spinning ? (
        <ActivityIndicator color={semanticColors.action.primary} size="large" />
      ) : null}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.note}>{note}</Text>
      {children}
    </View>
  );
}

/** Thanh toán `order`; gọi `onPaid` khi server xác nhận đã nhận tiền. */
export function TicketPaymentPanel({
  order,
  onPaid,
  onClose,
}: ITicketPaymentPanelProps) {
  const insets = useSafeAreaInsets();
  const { step, busy, error, handleNavigation, retry, cancel } =
    useTicketPayment(order, onPaid);

  if (step.kind === 'paying') {
    return (
      <WebView
        onNavigationStateChange={event => handleNavigation(event.url)}
        onShouldStartLoadWithRequest={request => !handleNavigation(request.url)}
        originWhitelist={['*']}
        source={{ html: step.html }}
        style={styles.web}
        testID="ticket-payment-webview"
      />
    );
  }
  if (step.kind !== 'result') {
    return step.kind === 'opening' ? (
      <Status
        note="Vui lòng chờ trong giây lát"
        spinning
        testID="ticket-opening"
        title="Đang mở trang thanh toán"
      />
    ) : (
      <Status
        note="Vui lòng giữ màn hình này, việc xác nhận mất vài giây"
        spinning
        testID="ticket-confirming"
        title="Đang xác nhận thanh toán"
      />
    );
  }

  const [title, note] = resultCopy(step.order);
  const pending = step.order.status === 'PENDING_PAYMENT';
  return (
    <View style={styles.root}>
      <Status note={error ?? note} testID="ticket-result" title={title}>
        {pending ? (
          <AppPaymentCountdown expiresAt={step.order.expiresAt} />
        ) : null}
      </Status>
      <View style={[styles.actions, { paddingBottom: insets.bottom + 16 }]}>
        {pending ? (
          <>
            <AppButton
              disabled={busy}
              label="Thanh toán lại"
              onPress={retry}
              size="lg"
            />
            <AppButton
              appearance="soft"
              disabled={busy}
              label="Hủy giữ chỗ"
              onPress={cancel}
              size="lg"
              variant="secondaryDark"
            />
          </>
        ) : (
          <AppButton label="Đóng" onPress={onClose} size="lg" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  web: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  status: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  title: {
    ...dsTypography.title,
    color: semanticColors.text.primary,
    textAlign: 'center',
  },
  note: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  actions: { gap: 10, paddingHorizontal: spacing.gutter },
});
