import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppMedal, medalForRank } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IMedalTableRow } from '../types/tournament.types';

export interface ITournamentMedalTableTabProps {
  readonly rows: readonly IMedalTableRow[];
}

/** Ô hạng: hạng 1-3 hiện huy chương, còn lại hiện số. */
function RankCell({ rank }: { readonly rank: number }) {
  const metal = medalForRank(rank);
  return (
    <View style={styles.rankCol}>
      {metal ? (
        <AppMedal metal={metal} size={24} />
      ) : (
        <Text style={[styles.cell, styles.rankText]}>{rank}</Text>
      )}
    </View>
  );
}

/** Tab bảng tổng sắp huy chương theo đoàn; hạng 1-3 hiện huy chương thay cho số. */
export function TournamentMedalTableTab({
  rows,
}: ITournamentMedalTableTabProps) {
  return (
    <View testID="tournament-medal-table-tab">
      <View style={styles.headRow}>
        <Text style={[styles.head, styles.rankCol]}>#</Text>
        <Text style={[styles.head, styles.teamCol]}>ĐOÀN</Text>
        <Text style={[styles.head, styles.numCol]}>HCV</Text>
        <Text style={[styles.head, styles.numCol]}>HCB</Text>
        <Text style={[styles.head, styles.numCol]}>HCĐ</Text>
        <Text style={[styles.head, styles.totalCol]}>TỔNG</Text>
      </View>
      {rows.map(row => (
        <View
          accessibilityLabel={`Hạng ${row.rank}, ${row.team}, ${row.gold} vàng, ${row.silver} bạc, ${row.bronze} đồng`}
          accessible
          key={row.team}
          style={styles.row}
          testID={`tournament-medal-row-${row.rank}`}
        >
          <RankCell rank={row.rank} />
          <Text style={[styles.team, styles.teamCol]}>{row.team}</Text>
          <Text
            style={[
              styles.cell,
              styles.numCol,
              { color: semanticColors.text.highlight },
            ]}
          >
            {row.gold}
          </Text>
          <Text style={[styles.cell, styles.numCol]}>{row.silver}</Text>
          <Text style={[styles.cell, styles.numCol]}>{row.bronze}</Text>
          <Text
            style={[
              styles.cell,
              styles.totalCol,
              { color: semanticColors.text.secondary },
            ]}
          >
            {row.total}
          </Text>
        </View>
      ))}
      <Text style={styles.footnote}>
        Xếp theo số huy chương vàng, sau đó bạc và đồng.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', gap: 6, paddingBottom: 8 },
  head: { ...dsTypography.overline, color: semanticColors.text.tertiary },
  row: {
    alignItems: 'center',
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
  },
  cell: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 14,
  },
  team: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  rankCol: { width: 28 },
  rankText: { color: semanticColors.text.tertiary },
  teamCol: { flex: 1, minWidth: 0 },
  numCol: { textAlign: 'center', width: 36 },
  totalCol: { textAlign: 'right', width: 40 },
  footnote: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    paddingTop: 12,
  },
});
