import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppCard } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IJudgeScore, IRoundScore } from '../types/tournament.types';

/** Thẻ điểm một hiệp: mỗi giám định một dòng, góc đỏ bên trái, góc xanh bên phải, đọc đối xứng qua giữa. */
export function MatchRoundCard({ round }: { readonly round: IRoundScore }) {
  return (
    <AppCard
      lapel={false}
      style={styles.card}
      testID={`match-score-round-${round.round}`}
    >
      <Text style={styles.title}>HIỆP {round.round}</Text>
      <View style={styles.row}>
        {['TECH', 'TRỪ', 'ĐIỂM', '', 'ĐIỂM', 'TRỪ', 'TECH'].map(
          (label, column) => (
            <Text key={column} style={[styles.cell, styles.columnLabel]}>
              {label}
            </Text>
          ),
        )}
      </View>
      {round.judges.map(judge => (
        <JudgeRow key={judge.judge} judge={judge} />
      ))}
    </AppCard>
  );
}

/** Một dòng: tech, điểm trừ, điểm hiệp của góc đỏ | ghế giám định | góc xanh theo thứ tự ngược lại. */
function JudgeRow({ judge }: { readonly judge: IJudgeScore }) {
  const { approved, blue, red } = judge;
  if (!approved) {
    return (
      <View style={[styles.row, styles.judgeRow]}>
        <Text style={styles.skipped}>{judge.judge} · không nộp phiếu</Text>
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={`${judge.judge}: đỏ ${red.win} điểm, tech ${red.tech}, trừ ${red.pen}; xanh ${blue.win} điểm, tech ${blue.tech}, trừ ${blue.pen}`}
      style={[styles.row, styles.judgeRow]}
      testID={`match-score-judge-${judge.judge}`}
    >
      <Text style={[styles.cell, styles.detail]}>{red.tech}</Text>
      <Text style={[styles.cell, styles.detail]}>{red.pen}</Text>
      <Text style={[styles.cell, styles.point]}>{red.win}</Text>
      <Text style={[styles.cell, styles.judge]}>{judge.judge}</Text>
      <Text style={[styles.cell, styles.point]}>{blue.win}</Text>
      <Text style={[styles.cell, styles.detail]}>{blue.pen}</Text>
      <Text style={[styles.cell, styles.detail]}>{blue.tech}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, padding: 16 },
  title: { ...dsTypography.overline, color: semanticColors.text.highlight },
  row: { alignItems: 'center', flexDirection: 'row' },
  judgeRow: {
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  cell: { flex: 1, textAlign: 'center' },
  columnLabel: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
    fontSize: 10,
    letterSpacing: 0,
  },
  point: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 20,
    lineHeight: 24,
  },
  detail: { ...dsTypography.body, color: semanticColors.text.secondary },
  judge: { ...dsTypography.bodyStrong, color: semanticColors.text.accent },
  skipped: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    textAlign: 'center',
  },
});
