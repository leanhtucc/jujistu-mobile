import { dsTypography, radius, semanticColors } from '@jujistu/shared/theme';
import { AppPressable } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IZoneAvailability, TZoneId } from '../types/ticket.types';

export interface ITicketSeatMapProps {
  readonly zones: readonly IZoneAvailability[];
  readonly onSelectZone: (zoneId: TZoneId) => void;
}

/** Giá làm tròn theo nghìn; khu không mở bán thì để trống. */
function priceLabel({ zone }: IZoneAvailability): string {
  return zone.capacity > 0 ? `${Math.round(zone.price / 1000)}K` : '';
}

/** Lấy khu theo id; sơ đồ luôn có đủ bốn khu a, b, c, vip nên không kiểm tra thiếu. */
function find(zones: readonly IZoneAvailability[], id: TZoneId) {
  return zones.find(item => item.zone.id === id) as IZoneAvailability;
}

/** Chọn màu viền, nền, chữ và chữ trạng thái theo khu: hết vé, đang chọn hoặc bình thường. */
function zoneColors(item: IZoneAvailability) {
  return {
    borderColor: item.soldOut
      ? semanticColors.border.strong
      : item.selected
      ? semanticColors.border.accent
      : semanticColors.border.subtle,
    backgroundColor: item.soldOut
      ? 'transparent'
      : item.selected
      ? semanticColors.background.accentTint
      : semanticColors.background.surfaceElevated,
    color: item.soldOut
      ? semanticColors.text.tertiary
      : item.selected
      ? semanticColors.text.accent
      : semanticColors.text.primary,
    stateColor: item.soldOut
      ? semanticColors.text.tertiary
      : item.selected
      ? semanticColors.text.primary
      : item.urgent
      ? semanticColors.text.error
      : semanticColors.text.tertiary,
  };
}

/** Nút bấm của một khu: đổi màu theo trạng thái, phóng nhẹ khi được chọn, thu nhỏ khi nhấn. */
function ZoneButton({
  item,
  onPress,
  children,
  style,
}: {
  readonly item: IZoneAvailability;
  readonly onPress: (zoneId: TZoneId) => void;
  readonly children: React.ReactNode;
  readonly style: object;
}) {
  const colors = zoneColors(item);

  return (
    <AppPressable
      accessibilityLabel={`${item.zone.name}, ${item.stateLabel}`}
      accessibilityRole="button"
      accessibilityState={{ selected: item.selected, disabled: item.soldOut }}
      onPress={() => onPress(item.zone.id)}
      style={({ pressed }) => [
        styles.zone,
        style,
        {
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          transform: [{ scale: pressed ? 0.96 : item.selected ? 1.02 : 1 }],
        },
        item.soldOut ? styles.zoneSoldOut : null,
      ]}
      testID={`ticket-zone-${item.zone.id}`}
    >
      {children}
    </AppPressable>
  );
}

/** Khu hai bên thảm (B, C): chữ cái khu, giá làm tròn theo nghìn và trạng thái còn vé. */
function SideZone({
  item,
  letter,
  onPress,
  style,
}: {
  readonly item: IZoneAvailability;
  readonly letter: string;
  readonly onPress: (zoneId: TZoneId) => void;
  readonly style: object;
}) {
  const colors = zoneColors(item);

  return (
    <ZoneButton item={item} onPress={onPress} style={[styles.side, style]}>
      <Text style={[styles.sideLetter, { color: colors.color }]}>{letter}</Text>
      <Text style={[styles.sidePrice, { color: colors.color }]}>
        {priceLabel(item)}
      </Text>
      <Text style={[styles.sideState, { color: colors.stateColor }]}>
        {item.stateLabel}
      </Text>
    </ZoneButton>
  );
}

/** Sơ đồ địa điểm; mỗi khu hiện tình trạng còn vé và gọi `onSelectZone` khi bấm. */
export function TicketSeatMap({ zones, onSelectZone }: ITicketSeatMapProps) {
  const a = find(zones, 'a');
  const b = find(zones, 'b');
  const c = find(zones, 'c');
  const vip = find(zones, 'vip');
  const aColors = zoneColors(a);
  const vipColors = zoneColors(vip);

  return (
    <View style={styles.root} testID="ticket-seat-map">
      <ZoneButton item={a} onPress={onSelectZone} style={styles.top}>
        <View style={styles.topText}>
          <Text style={[styles.topName, { color: aColors.color }]}>
            {a.zone.name}
          </Text>
          <Text style={styles.topHint}>CHÍNH DIỆN · GHẾ SỐ</Text>
        </View>
        <View style={styles.topRight}>
          <Text style={[styles.topPrice, { color: aColors.color }]}>
            {priceLabel(a)}
          </Text>
          <Text style={[styles.sideState, { color: aColors.stateColor }]}>
            {a.stateLabel}
          </Text>
        </View>
      </ZoneButton>

      <View style={styles.middle}>
        <SideZone
          item={b}
          letter="B"
          onPress={onSelectZone}
          style={styles.leftSide}
        />
        <ZoneButton item={vip} onPress={onSelectZone} style={styles.vip}>
          <View style={styles.vipHead}>
            <Text style={[styles.vipTitle, { color: vipColors.color }]}>
              VIP SÁT THẢM
            </Text>
            <Text style={[styles.sideState, { color: vipColors.stateColor }]}>
              {vip.stateLabel}
            </Text>
          </View>
          <View style={styles.matWrap}>
            <View style={styles.matFrame}>
              <View style={styles.mat}>
                <Text style={styles.matLabel}>THẢM 1</Text>
              </View>
            </View>
          </View>
          <Text style={[styles.vipPrice, { color: vipColors.color }]}>
            {priceLabel(vip)}
          </Text>
        </ZoneButton>
        <SideZone
          item={c}
          letter="C"
          onPress={onSelectZone}
          style={styles.rightSide}
        />
      </View>

      <View style={styles.referee}>
        <Text style={styles.refereeText}>BÀN TRỌNG TÀI · CAMERA</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: radius.banner,
    borderWidth: 1,
    gap: 6,
    padding: 10,
  },
  zone: { borderWidth: 1 },
  zoneSoldOut: { borderStyle: 'dashed' },
  top: {
    alignItems: 'center',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    flexDirection: 'row',
    height: 62,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  topText: { gap: 3 },
  topName: { ...dsTypography.bodyStrong, fontSize: 15 },
  topHint: { ...dsTypography.overline, color: semanticColors.text.tertiary },
  topRight: { alignItems: 'flex-end', gap: 3 },
  topPrice: { ...dsTypography.counter, fontSize: 13 },
  middle: { flexDirection: 'row', gap: 6, height: 184 },
  side: {
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
    width: 54,
  },
  leftSide: {
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 6,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 6,
  },
  rightSide: {
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 12,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 12,
  },
  sideLetter: { ...dsTypography.stat, fontSize: 22, lineHeight: 24 },
  sidePrice: { ...dsTypography.counter, fontSize: 11, lineHeight: 12 },
  sideState: { ...dsTypography.overline, fontSize: 9, lineHeight: 11 },
  vip: { borderRadius: 8, flex: 1, gap: 8, padding: 10 },
  vipHead: { flexDirection: 'row', justifyContent: 'space-between' },
  vipTitle: dsTypography.overline,
  matWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  matFrame: {
    backgroundColor: semanticColors.background.dangerTint,
    borderRadius: 4,
    height: 96,
    padding: 10,
    width: 96,
  },
  mat: {
    alignItems: 'center',
    backgroundColor: semanticColors.action.primary,
    borderRadius: 2,
    flex: 1,
    justifyContent: 'center',
  },
  matLabel: { ...dsTypography.overline, color: semanticColors.text.primary },
  vipPrice: { ...dsTypography.counter, fontSize: 12, textAlign: 'center' },
  referee: {
    alignItems: 'center',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderColor: semanticColors.border.default,
    borderRadius: 6,
    borderStyle: 'dashed',
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
  },
  refereeText: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
  },
});
