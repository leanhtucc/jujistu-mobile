import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppCard } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { sumCorner } from '../data/match-score-selectors';
import type { ICornerScore, IRoundScore } from '../types/tournament.types';

/** Thẻ cuối màn điểm: tổng điểm, tổng tech và tổng điểm trừ của hai góc, cộng mọi giám định, mọi hiệp. */
export function MatchTotalCard({
  rounds,
}: {
  readonly rounds: readonly IRoundScore[];
}) {
  // Phiếu không nộp vẫn mang điểm nháp (mặc định 10) nên phải bỏ ra, giống cách bàn trọng tài tính
  const judges = rounds
    .flatMap(round => round.judges)
    .filter(judge => judge.approved);
  // Chưa có phiếu nào được duyệt thì hiện dấu gạch thay vì 0 – 0, để không nhầm là đã có điểm
  const total = (corner: 'red' | 'blue', field: keyof ICornerScore) =>
    judges.length > 0 ? sumCorner(judges, corner, field) : '–';

  return (
    <AppCard
      lapel={false}
      style={styles.card}
      testID="match-score-total"
      variant="elevated"
    >
      <View style={styles.row}>
        <CornerTotal
          color={semanticColors.brand.red}
          label="ĐỎ"
          total={total('red', 'win')}
        />
        <Text style={styles.title}>TỔNG ĐIỂM</Text>
        <CornerTotal
          color={semanticColors.brand.blue}
          label="XANH"
          total={total('blue', 'win')}
        />
      </View>
      <DetailRow
        blue={total('blue', 'tech')}
        label="Tech"
        red={total('red', 'tech')}
      />
      <DetailRow
        blue={total('blue', 'pen')}
        label="Điểm trừ"
        red={total('red', 'pen')}
      />
    </AppCard>
  );
}

interface ICornerTotalProps {
  readonly color: string;
  readonly label: string;
  readonly total: number | string;
}

function CornerTotal({ color, label, total }: ICornerTotalProps) {
  return (
    <View style={styles.side}>
      <Text
        accessibilityLabel={`Tổng điểm góc ${label.toLowerCase()}: ${total}`}
        style={styles.total}
        testID={`match-score-total-${label}`}
      >
        {total}
      </Text>
      <View style={[styles.bar, { backgroundColor: color }]} />
    </View>
  );
}

interface IDetailRowProps {
  readonly label: string;
  readonly red: number | string;
  readonly blue: number | string;
}

function DetailRow({ label, red, blue }: IDetailRowProps) {
  return (
    <View style={[styles.row, styles.detailRow]}>
      <Text style={[styles.side, styles.detail]}>{red}</Text>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.side, styles.detail]}>{blue}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, padding: 16 },
  row: { alignItems: 'center', flexDirection: 'row' },
  side: { flex: 1 },
  // Ba cột rộng bằng nhau để nhãn giữa thẳng hàng và không bị cắt chữ
  title: {
    ...dsTypography.overline,
    color: semanticColors.text.highlight,
    flex: 1,
    textAlign: 'center',
  },
  total: {
    ...dsTypography.display,
    color: semanticColors.text.primary,
    textAlign: 'center',
  },
  bar: { alignSelf: 'center', height: 4, marginTop: 4, width: 48 },
  detailRow: {
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    paddingTop: 8,
  },
  detail: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
    textAlign: 'center',
  },
  detailLabel: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    textAlign: 'center',
  },
});
