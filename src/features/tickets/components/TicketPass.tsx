import {
  dsTypography,
  primitiveColors,
  semanticColors,
} from '@jujistu/shared/theme';
import { AppButton, AppStampIn } from '@jujistu/ui';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { buildQrPath } from '../data/ticket-selectors';
import type { ITicketOrder } from '../types/ticket.types';

// Viền trắng quanh mã QR theo chuẩn, tính bằng số ô; thiếu viền thì máy quét khó nhận
const QUIET_ZONE = 4;

export interface ITicketPassProps {
  /** Đơn đã thanh toán. */
  readonly order: ITicketOrder;
}

/** Mã QR chứa mã vé, nhân viên quét ở cổng. */
function Qr({ code }: { readonly code: string }) {
  const { size, path } = useMemo(() => buildQrPath(code), [code]);
  const box = size + QUIET_ZONE * 2;
  return (
    <View style={styles.qrFrame} testID="ticket-qr">
      <Svg
        accessibilityLabel="Mã QR vào cổng"
        height="100%"
        viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${box} ${box}`}
        width="100%"
      >
        <Path d={path} fill={semanticColors.text.inverse} />
      </Svg>
    </View>
  );
}

/** Thẻ vé của một đơn đã thanh toán: sự kiện, mã QR của từng ghế và nút chỉ đường. */
export function TicketPass({ order }: ITicketPassProps) {
  const [seatIndex, setSeatIndex] = useState(0);
  const { session, tickets } = order;
  const ticket = tickets[seatIndex];
  const pad = (value: number) => String(value).padStart(2, '0');
  const infoRows = [
    { label: 'NGÀY', value: session.fullDate },
    {
      label: 'MỞ CỬA',
      value: `${session.openTime} · bắt đầu ${session.startTime}`,
    },
    { label: 'CỔNG', value: session.gate },
    { label: 'KHU', value: order.zoneName },
  ];
  // Không mở được app bản đồ thì thôi, địa điểm vẫn ghi trên vé
  const openMap = () =>
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        session.venue,
      )}`,
    ).catch(() => undefined);

  return (
    <View style={styles.wrap}>
      <View style={styles.root} testID="ticket-pass">
        <View style={styles.top}>
          <View style={styles.topText}>
            <Text style={styles.event}>{session.eventName.toUpperCase()}</Text>
            <Text style={styles.kind}>{session.kind}</Text>
            <Text style={styles.venue}>{session.venue}</Text>
          </View>
          <View style={styles.info}>
            {infoRows.map(row => (
              <View key={row.label} style={styles.infoCell}>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue}>{row.value}</Text>
              </View>
            ))}
          </View>
          <AppStampIn delay={350} style={styles.stampSlot}>
            <View style={styles.stamp}>
              <Text style={styles.stampText}>
                {ticket?.used ? 'ĐÃ\nSỬ DỤNG' : 'ĐÃ THANH\nTOÁN'}
              </Text>
            </View>
          </AppStampIn>
        </View>

        <View style={styles.tear}>
          <View style={styles.tearLine} />
          <View style={[styles.notch, styles.notchLeft]} />
          <View style={[styles.notch, styles.notchRight]} />
        </View>

        <View style={styles.bottom}>
          {ticket?.code ? <Qr code={ticket.code} /> : null}
          <View style={styles.bottomText}>
            <View>
              <Text style={styles.infoLabel}>
                {`VÉ ${pad(seatIndex + 1)} / ${pad(tickets.length)}`}
              </Text>
              <Text style={styles.code}>{ticket?.code}</Text>
            </View>
            <View>
              <Text style={styles.infoLabel}>GHẾ</Text>
              <View style={styles.seats}>
                {tickets.map(({ label }, index) => {
                  const selected = index === seatIndex;
                  return (
                    <Pressable
                      accessibilityLabel={`Xem mã vé ${label}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={label}
                      onPress={() => setSeatIndex(index)}
                      style={[
                        styles.seat,
                        selected ? styles.seatSelected : null,
                      ]}
                      testID={`ticket-pass-seat-${index}`}
                    >
                      <Text
                        style={[
                          styles.seatText,
                          {
                            color: selected
                              ? semanticColors.background.gi
                              : semanticColors.text.inverse,
                          },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </View>

      <Text style={styles.note}>
        Xuất trình mã QR tại {session.gate} · mở cửa {session.openTime}. Mỗi mã
        dùng cho một người vào cửa, không chia sẻ ảnh mã cho người khác.
      </Text>
      <AppButton
        appearance="soft"
        label="Chỉ đường"
        onPress={openMap}
        variant="secondaryDark"
      />
    </View>
  );
}

const INK_MUTED = semanticColors.text.inverseMuted;

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  root: {
    backgroundColor: semanticColors.background.gi,
    borderRadius: 18,
  },
  top: { gap: 16, paddingBottom: 14, paddingHorizontal: 18, paddingTop: 20 },
  topText: { paddingRight: 96 },
  event: { ...dsTypography.overline, color: semanticColors.action.primary },
  kind: {
    ...dsTypography.title,
    color: semanticColors.text.inverse,
    marginTop: 6,
  },
  venue: {
    ...dsTypography.body,
    color: INK_MUTED,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  info: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  infoCell: { width: '50%' },
  infoLabel: { ...dsTypography.overline, color: INK_MUTED },
  infoValue: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.inverse,
    marginTop: 4,
  },
  stampSlot: { position: 'absolute', right: 14, top: 18 },
  stamp: {
    borderColor: semanticColors.action.primary,
    borderRadius: 6,
    borderWidth: 2,
    paddingHorizontal: 8,
    paddingVertical: 7,
    transform: [{ rotate: '-7deg' }],
  },
  stampText: {
    ...dsTypography.counter,
    color: semanticColors.action.primary,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 12,
    textAlign: 'center',
  },
  tear: { height: 24 },
  tearLine: {
    backgroundColor: semanticColors.border.inverse,
    height: 1,
    left: 18,
    opacity: 0.4,
    position: 'absolute',
    right: 18,
    top: 11,
  },
  notch: {
    backgroundColor: semanticColors.background.canvas,
    borderRadius: 12,
    height: 24,
    position: 'absolute',
    top: 0,
    width: 24,
  },
  notchLeft: { left: -12 },
  notchRight: { right: -12 },
  bottom: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
    paddingBottom: 20,
    paddingHorizontal: 18,
    paddingTop: 6,
  },
  qrFrame: {
    aspectRatio: 1,
    backgroundColor: primitiveColors.neutral[0],
    borderRadius: 10,
    width: 148,
  },
  bottomText: { flex: 1, gap: 12, minWidth: 0 },
  code: {
    ...dsTypography.counter,
    color: semanticColors.text.inverse,
    marginTop: 4,
  },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  seat: {
    alignItems: 'center',
    borderColor: semanticColors.border.inverse,
    borderRadius: 4,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    minWidth: 44,
    paddingHorizontal: 8,
  },
  seatSelected: {
    backgroundColor: semanticColors.text.inverse,
    borderColor: semanticColors.text.inverse,
    transform: [{ rotate: '-2deg' }],
  },
  seatText: { ...dsTypography.counter },
  note: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
    paddingHorizontal: 12,
    textAlign: 'center',
  },
});
