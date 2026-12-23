import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppIcon, AppPressable } from '@jujistu/ui';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { ITicketSession } from '../data/home-content';

/** Tính độ rộng card sự kiện từ độ rộng cửa sổ (trừ 31, tối đa 715) để layout thích ứng phone và tablet (ADR-0010). Tách riêng để unit test không cần render. */
export function resolveHomeEventCardWidth(windowWidth: number): number {
  return Math.min(715, Math.max(0, windowWidth - 31));
}

export interface IHomeEventTicketSectionProps {
  readonly sessions: ReadonlyArray<ITicketSession>;
  readonly onPressChooseSeat?: (session: ITicketSession) => void;
}

/** Khối vé vào sân: chọn buổi thi đấu, xem số chỗ còn theo khu và bấm "chọn chỗ" để sang mua vé. */
export function HomeEventTicketSection({
  sessions,
  onPressChooseSeat,
}: IHomeEventTicketSectionProps) {
  // Buổi đang chọn; rơi về buổi đầu nếu index không còn hợp lệ
  const [selectedSessionIndex, setSelectedSessionIndex] = useState(0);
  const activeSession = sessions[selectedSessionIndex] ?? sessions[0];

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Vé vào sân</Text>
      </View>

      {/* Chọn buổi theo ngày (cuộn ngang) */}
      <ScrollView
        contentContainerStyle={styles.sessionsScrollContent}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sessionsScroll}
      >
        {sessions.map((sess, index) => {
          const isSelected = index === selectedSessionIndex;
          return (
            <AppPressable
              accessibilityLabel={`${sess.date} - ${sess.shortKind}`}
              accessibilityRole="button"
              key={sess.id}
              onPress={() => setSelectedSessionIndex(index)}
              style={({ pressed }) => [
                styles.sessionChip,
                isSelected && styles.sessionChipSelected,
                pressed && styles.sessionChipPressed,
                { transform: [{ rotate: isSelected ? '-1.2deg' : '0deg' }] },
              ]}
            >
              <Text
                style={[styles.chipDate, isSelected && styles.chipDateSelected]}
              >
                {sess.date} · {sess.dayOfWeek}
              </Text>
              <Text
                style={[styles.chipKind, isSelected && styles.chipKindSelected]}
              >
                {sess.shortKind}
              </Text>
            </AppPressable>
          );
        })}
      </ScrollView>

      {/* Thẻ vé của buổi đang chọn */}
      {activeSession && (
        <View style={styles.voucherContainer}>
          <AppPressable
            accessibilityLabel={`Chọn chỗ cho ${activeSession.title}`}
            accessibilityRole="button"
            onPress={() => onPressChooseSeat?.(activeSession)}
            style={({ pressed }) => [
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
          >
            <View style={styles.voucherCard}>
              {/* Bên trái: thông tin buổi và thanh tiến độ từng khu */}
              <View style={styles.voucherLeft}>
                <View>
                  <Text style={styles.ticketOverline}>
                    {activeSession.date} · MỞ CỬA {activeSession.openTime} · THI
                    ĐẤU {activeSession.time}
                  </Text>
                  <Text numberOfLines={1} style={styles.ticketTitle}>
                    {activeSession.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.ticketMeta}>
                    {activeSession.venue}
                  </Text>
                </View>

                {/* Mỗi khu: tên, thanh còn lại, số chỗ còn; đỏ khi sắp hết */}
                <View style={styles.zonesList}>
                  {activeSession.zones.map(zone => (
                    <View key={zone.name} style={styles.zoneRow}>
                      <Text numberOfLines={1} style={styles.zoneName}>
                        {zone.name}
                      </Text>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressBar,
                            {
                              width: `${zone.percent}%`,
                              backgroundColor: zone.isLow
                                ? semanticColors.status.live
                                : semanticColors.text.accent,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.zoneCount,
                          zone.isLow && styles.zoneCountLow,
                        ]}
                      >
                        CÒN {zone.left}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Bên phải: giá từ và nút chọn chỗ */}
              <View style={styles.voucherRight}>
                <Text style={styles.fromLabel}>TỪ</Text>
                <Text style={styles.priceAmount}>
                  {activeSession.fromPrice.toLocaleString('vi-VN')}
                </Text>
                <Text style={styles.unitLabel}>đ / VÉ</Text>

                <View style={styles.chooseAction}>
                  <Text style={styles.chooseText}>CHỌN CHỖ</Text>
                  <AppIcon
                    color={semanticColors.text.accent}
                    name="arrowRight"
                    size={10}
                  />
                </View>
              </View>

              {/* Đường đứt nét và hai khuyết tròn giả dạng vé (đặt tuyệt đối) */}
              <View pointerEvents="none" style={styles.dashedLine} />
              <View pointerEvents="none" style={styles.notchTop} />
              <View pointerEvents="none" style={styles.notchBottom} />
            </View>
          </AppPressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  sessionsScroll: {
    flexGrow: 0,
  },
  sessionsScrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 8,
  },
  sessionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    gap: 2,
  },
  sessionChipSelected: {
    borderColor: semanticColors.border.accent,
    backgroundColor: semanticColors.background.surfaceSubtle,
  },
  sessionChipPressed: {
    opacity: 0.85,
  },
  chipDate: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  chipDateSelected: {
    color: semanticColors.text.accent,
  },
  chipKind: {
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 13,
  },
  chipKindSelected: {
    color: semanticColors.text.accent,
  },
  voucherContainer: {
    paddingHorizontal: 16,
  },
  voucherCard: {
    flexDirection: 'row',
    borderRadius: 16,
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  voucherLeft: {
    flex: 1,
    padding: 14,
    gap: 12,
    minWidth: 0,
  },
  ticketOverline: {
    color: semanticColors.text.highlight,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 0.2,
  },
  ticketTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 15,
    lineHeight: 19,
    marginTop: 2,
  },
  ticketMeta: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.medium,
    fontSize: 11,
    marginTop: 2,
  },
  zonesList: {
    gap: 6,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  zoneName: {
    width: 82,
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 11,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: semanticColors.background.surfaceElevated,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  zoneCount: {
    width: 50,
    textAlign: 'right',
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  zoneCountLow: {
    color: semanticColors.text.error,
  },
  dashedLine: {
    position: 'absolute',
    top: 14,
    bottom: 14,
    right: 104,
    width: 1,
    borderLeftWidth: 1,
    borderColor: semanticColors.border.strong,
    borderStyle: 'dashed',
  },
  notchTop: {
    position: 'absolute',
    top: -9,
    right: 95,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: semanticColors.background.canvas,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
  },
  notchBottom: {
    position: 'absolute',
    bottom: -9,
    right: 95,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: semanticColors.background.canvas,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
  },
  voucherRight: {
    width: 104,
    backgroundColor: semanticColors.background.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 2,
  },
  fromLabel: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 9,
    letterSpacing: 1,
  },
  priceAmount: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 20,
    letterSpacing: -0.5,
  },
  unitLabel: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  chooseAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  chooseText: {
    color: semanticColors.text.accent,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 0.5,
  },
});
