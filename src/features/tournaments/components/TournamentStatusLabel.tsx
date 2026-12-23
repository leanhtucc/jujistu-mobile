import { dsTypography, radius, semanticColors } from '@jujistu/shared/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { TTournamentStatus } from '../types/tournament.types';

export interface ITournamentStatusLabelProps {
  readonly status: TTournamentStatus;
  readonly label: string;
  /** `hero`: nhãn nằm trên băng xanh, dùng vàng (hoặc trắng khi đang diễn ra) cho đủ tương phản. */
  readonly tone?: 'default' | 'hero';
}

// Màu chữ nhãn theo trạng thái giải
const STATUS_COLORS: Record<TTournamentStatus, string> = {
  live: semanticColors.text.live,
  upcoming: semanticColors.text.accent,
  done: semanticColors.text.tertiary,
};

/** Nhãn trạng thái giải (đang diễn ra, sắp diễn ra, đã kết thúc); giải đang diễn ra có thêm chấm live. */
export function TournamentStatusLabel({
  status,
  label,
  tone = 'default',
}: ITournamentStatusLabelProps) {
  const heroColor =
    status === 'live'
      ? semanticColors.text.primary
      : semanticColors.text.highlight;
  const color = tone === 'hero' ? heroColor : STATUS_COLORS[status];
  return (
    <View style={styles.root} testID="tournament-status-label">
      {status === 'live' ? (
        <View
          style={[styles.liveDot, tone === 'hero' ? styles.liveDotHero : null]}
          testID="tournament-live-dot"
        />
      ) : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  liveDot: {
    backgroundColor: semanticColors.status.live,
    borderRadius: radius.full,
    height: 7,
    width: 7,
  },
  liveDotHero: {
    borderColor: semanticColors.text.primary,
    borderWidth: 1,
    height: 9,
    width: 9,
  },
  label: dsTypography.overline,
});
