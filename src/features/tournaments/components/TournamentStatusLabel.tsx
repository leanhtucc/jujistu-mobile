import { dsTypography, radius, semanticColors } from '@jujistu/shared/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { TTournamentStatus } from '../types/tournament.types';

export interface ITournamentStatusLabelProps {
  readonly status: TTournamentStatus;
  readonly label: string;
}

// Màu chữ nhãn theo trạng thái giải
const STATUS_COLORS: Record<TTournamentStatus, string> = {
  live: semanticColors.text.accent,
  upcoming: semanticColors.text.secondary,
  done: semanticColors.text.tertiary,
};

/** Nhãn trạng thái giải (đang diễn ra, sắp diễn ra, đã kết thúc); giải đang diễn ra có thêm chấm live. */
export function TournamentStatusLabel({
  status,
  label,
}: ITournamentStatusLabelProps) {
  return (
    <View style={styles.root} testID="tournament-status-label">
      {status === 'live' ? (
        <View style={styles.liveDot} testID="tournament-live-dot" />
      ) : null}
      <Text style={[styles.label, { color: STATUS_COLORS[status] }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  liveDot: {
    backgroundColor: semanticColors.action.primary,
    borderRadius: radius.full,
    height: 7,
    width: 7,
  },
  label: dsTypography.overline,
});
