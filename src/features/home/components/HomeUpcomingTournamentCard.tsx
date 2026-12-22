import { primitiveColors } from '@jujistu/shared/theme';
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

  // Tính lại từ đồng hồ thật mỗi giây nên không lệch khi app xuống nền rồi quay lại
  useEffect(() => {
    setSecondsLeft(secondsUntil(startsAt));
    const timer = setInterval(
      () => setSecondsLeft(secondsUntil(startsAt)),
      1000,
    );
    return () => clearInterval(timer);
  }, [startsAt]);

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
    borderColor: primitiveColors.alpha.white10,
    backgroundColor: primitiveColors.neutral[900],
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
    backgroundColor: 'rgba(11, 10, 10, 0.75)',
  },
  content: {
    padding: 16,
    gap: 14,
  },
  overline: {
    color: primitiveColors.orange[500],
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: primitiveColors.neutral[0],
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
    marginTop: 4,
  },
  venue: {
    color: primitiveColors.neutral[300],
    fontSize: 12,
    fontWeight: '500',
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 1,
    borderColor: primitiveColors.alpha.white10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownValue: {
    color: primitiveColors.neutral[0],
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 24,
  },
  countdownLabel: {
    color: primitiveColors.neutral[300],
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 4,
  },
});
