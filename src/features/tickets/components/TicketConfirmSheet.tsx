import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppBottomSheet, AppButton } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ISummaryRow } from '../hooks/use-ticket-purchase';

export interface ITicketConfirmSheetProps {
  readonly visible: boolean;
  readonly rows: readonly ISummaryRow[];
  readonly total: string;
  readonly placing: boolean;
  readonly error: string | null;
  readonly onClose: () => void;
  readonly onPlaceOrder: () => void;
  /** Có khi lỗi là do còn đơn cũ chờ thanh toán. */
  readonly onOpenMyTickets?: () => void;
}

/** Bottom sheet tóm tắt đơn (các dòng, tổng tiền), điều kiện giữ chỗ, và nút đặt vé. */
export function TicketConfirmSheet({
  visible,
  rows,
  total,
  placing,
  error,
  onClose,
  onPlaceOrder,
  onOpenMyTickets,
}: ITicketConfirmSheetProps) {
  return (
    <AppBottomSheet
      onClose={onClose}
      testID="ticket-confirm-sheet"
      title="Xác nhận đặt vé"
      visible={visible}
    >
      <View style={styles.content}>
        <View>
          {rows.map(row => (
            <View key={row.label} style={styles.row}>
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text style={styles.rowValue}>{row.value}</Text>
            </View>
          ))}
          <View style={styles.total}>
            <Text style={styles.totalLabel}>Tổng cộng</Text>
            <Text style={styles.totalValue} testID="ticket-total">
              {total}
            </Text>
          </View>
        </View>

        <Text style={styles.terms}>
          Thanh toán qua cổng SePay. Chỗ được giữ 15 phút; đơn chưa thanh toán
          hủy được bất cứ lúc nào. Vé đã thanh toán muốn hủy cần liên hệ ban tổ
          chức.
        </Text>

        {error ? (
          <Text
            accessibilityLiveRegion="polite"
            style={styles.error}
            testID="ticket-place-error"
          >
            {error}
          </Text>
        ) : null}

        {onOpenMyTickets ? (
          <AppButton
            label="Mở vé của tôi"
            onPress={onOpenMyTickets}
            size="lg"
          />
        ) : (
          <AppButton
            beltTip
            label={`Giữ chỗ và thanh toán · ${total}`}
            loading={placing}
            onPress={onPlaceOrder}
            size="lg"
          />
        )}
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  row: {
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 16,
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  rowLabel: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 18,
  },
  rowValue: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
    flexShrink: 1,
    fontSize: 13,
    textAlign: 'right',
  },
  total: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  totalLabel: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
  },
  totalValue: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 20,
    lineHeight: 22,
  },
  error: { ...dsTypography.body, color: semanticColors.status.error },
  terms: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
  },
});
