import { useScreenActive } from '@jujistu/shared/hooks/use-screen-active';
import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppPressable } from '@jujistu/ui';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { IHomeUpcomingTournament } from '../data/home-content';

export interface IHomeUpcomingTournamentCardProps {
  readonly tournament: IHomeUpcomingTournament;
  readonly onPressTournament?: (tournament: IHomeUpcomingTournament) => void;
}

/** Số giây còn lại tới `startsAt`, dừng ở 0. */
function secondsUntil(startsAt: number): number {
  return Math.max(0, Math.floor((startsAt - Date.now()) / 1000));
}

/** Card giải đấu sắp tới với đồng hồ đếm ngược tới giờ khai mạc; bấm để mở chi tiết giải. */
export function HomeUpcomingTournamentCard({
  tournament,
  onPressTournament,
}: IHomeUpcomingTournamentCardProps) {
  const { startsAt } = tournament;
  const [secondsLeft, setSecondsLeft] = useState(() => secondsUntil(startsAt));
  const active = useScreenActive();

  // Tính lại từ đồng hồ thật mỗi giây nên không lệch khi app xuống nền rồi quay lại; Home bị che thì dừng
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    setSecondsLeft(secondsUntil(startsAt));
    const timer = setInterval(
      () => setSecondsLeft(secondsUntil(startsAt)),
      1000,
    );
    return () => clearInterval(timer);
  }, [active, startsAt]);

  // Tách tổng số giây còn lại thành ngày/giờ/phút/giây, luôn đủ 2 chữ số
  const days = String(Math.floor(secondsLeft / 86400)).padStart(2, '0');
  const hours = String(Math.floor((secondsLeft % 86400) / 3600)).padStart(
    2,
    '0',
  );
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(
    2,
    '0',
  );
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const countdownItems = [
    { value: days, label: 'NGÀY' },
    { value: hours, label: 'GIỜ' },
    { value: minutes, label: 'PHÚT' },
    { value: seconds, label: 'GIÂY' },
  ];

  return (
    <View style={styles.root}>
      <AppPressable
        accessibilityLabel={tournament.name}
        accessibilityRole="button"
        onPress={() => onPressTournament?.(tournament)}
        style={styles.cardContainer}
      >
        <Image
          resizeMode="cover"
          source={tournament.banner}
          style={[StyleSheet.absoluteFill, styles.bannerImage]}
        />
        {/* Lớp phủ tối để chữ nổi trên ảnh banner */}
        <View style={styles.overlay} />

        <View style={styles.content}>
          <View>
            <Text style={styles.overline}>{tournament.overline}</Text>
            <Text numberOfLines={2} style={styles.title}>
              {tournament.name}
            </Text>
            <Text numberOfLines={1} style={styles.venue}>
              {tournament.venue}
            </Text>
          </View>

          {/* Đồng hồ đếm ngược 4 ô: ngày, giờ, phút, giây */}
          <View style={styles.countdownRow}>
            {countdownItems.map(item => (
              <View key={item.label} style={styles.countdownBox}>
                <Text style={styles.countdownValue}>{item.value}</Text>
                <Text style={styles.countdownLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: 16,
  },
  cardContainer: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    backgroundColor: semanticColors.background.canvas,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  bannerImage: {
    opacity: 0.5,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: semanticColors.background.overlay,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  overline: {
    color: semanticColors.text.highlight,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 18,
    lineHeight: 22,
    marginTop: 4,
  },
  venue: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.medium,
    fontSize: 12,
    marginTop: 4,
  },
  countdownRow: {
    flexDirection: 'row',
    gap: 8,
  },
  countdownBox: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: semanticColors.background.glass,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownValue: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
    lineHeight: 24,
  },
  countdownLabel: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 9,
    letterSpacing: 0.8,
    marginTop: 4,
  },
});
