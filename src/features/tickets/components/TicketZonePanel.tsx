import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppCard, AppQuantityStepper } from '@jujistu/ui';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatVnd } from '../data/ticket-selectors';
import type { ISeat, ISeatRow, ITicketZone } from '../types/ticket.types';

export interface ITicketZonePanelProps {
  readonly zone: ITicketZone;
  readonly seatRows: readonly ISeatRow[];
  readonly quantity: number;
  /** Số vé tự do tối đa mua được lúc này. */
  readonly maxQuantity: number;
  readonly onToggleSeat: (seatId: string) => void;
  readonly onChangeQuantity: (delta: number) => void;
}

/** Một ô ghế: hiện số ghế, đổi kiểu khi được chọn và vô hiệu hoá khi đã bán. */
function SeatButton({
  seat,
  onPress,
}: {
  readonly seat: ISeat;
  readonly onPress: (seatId: string) => void;
}) {
  const selected = seat.state === 'selected';
  const sold = seat.state === 'sold';

  return (
    <Pressable
      accessibilityLabel={`Ghế ${seat.id}${sold ? ', đã bán' : ''}`}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: sold }}
      onPress={() => onPress(seat.id)}
      style={[
        styles.seat,
        selected ? styles.seatSelected : null,
        sold ? styles.seatSold : null,
      ]}
      testID={`ticket-seat-${seat.id}`}
    >
      <Text
        style={[styles.seatNumber, selected ? styles.seatNumberSelected : null]}
      >
        {seat.number}
      </Text>
    </Pressable>
  );
}

/** Lưới ghế cho khu có số ghế, hoặc bộ chọn số lượng cho khu ghế tự do. */
export function TicketZonePanel({
  zone,
  seatRows,
  quantity,
  maxQuantity,
  onToggleSeat,
  onChangeQuantity,
}: ITicketZonePanelProps) {
  return (
    <AppCard lapel={false} style={styles.card} testID="ticket-zone-panel">
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.title}>
            {zone.generalAdmission
              ? `${zone.name} · ghế tự do`
              : `Chọn ghế · ${zone.name}`}
          </Text>
          <Text style={styles.note}>{zone.note}</Text>
        </View>
        <Text style={styles.price}>{formatVnd(zone.price)}</Text>
      </View>

      {zone.generalAdmission ? (
        <View style={styles.general}>
          <Text style={styles.generalLabel}>Số lượng vé</Text>
          <AppQuantityStepper
            decrementDisabled={quantity <= 1}
            decrementLabel="Bớt vé"
            incrementDisabled={quantity >= maxQuantity}
            incrementLabel="Thêm vé"
            onDecrement={() => onChangeQuantity(-1)}
            onIncrement={() => onChangeQuantity(1)}
            testID="ticket-general-quantity"
            value={quantity}
          />
        </View>
      ) : (
        <View style={styles.seats} testID="ticket-seat-grid">
          <View style={styles.direction}>
            <View style={styles.directionLine} />
            <Text style={styles.directionText}>HƯỚNG THẢM</Text>
            <View style={styles.directionLine} />
          </View>
          {seatRows.map(row => (
            <View key={row.label} style={styles.row}>
              <Text style={styles.rowLabel}>{row.label}</Text>
              <View style={styles.group}>
                {row.left.map(seat => (
                  <SeatButton
                    key={seat.id}
                    onPress={onToggleSeat}
                    seat={seat}
                  />
                ))}
              </View>
              <View style={styles.group}>
                {row.right.map(seat => (
                  <SeatButton
                    key={seat.id}
                    onPress={onToggleSeat}
                    seat={seat}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, padding: 16 },
  head: { flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  headText: { flex: 1, minWidth: 0 },
  title: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  note: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  price: { ...dsTypography.counter, color: semanticColors.text.accent },
  general: {
    alignItems: 'center',
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
  generalLabel: { ...dsTypography.body, color: semanticColors.text.secondary },
  seats: { gap: 7 },
  direction: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
    paddingLeft: 24,
  },
  directionLine: {
    backgroundColor: semanticColors.border.strong,
    borderRadius: 1,
    flex: 1,
    height: 2,
    opacity: 0.7,
  },
  directionText: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
  },
  row: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  rowLabel: {
    ...dsTypography.counter,
    color: semanticColors.text.tertiary,
    fontSize: 11,
    width: 16,
  },
  group: { flex: 1, flexDirection: 'row', gap: 5 },
  seat: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surfaceElevated,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderColor: semanticColors.border.strong,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 1,
    flex: 1,
    height: 34,
    justifyContent: 'center',
  },
  seatSelected: {
    backgroundColor: semanticColors.text.accent,
    borderColor: semanticColors.border.accent,
  },
  seatSold: { backgroundColor: 'transparent', opacity: 0.3 },
  seatNumber: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 11,
    lineHeight: 13,
  },
  seatNumberSelected: { color: semanticColors.text.onAccent },
});
