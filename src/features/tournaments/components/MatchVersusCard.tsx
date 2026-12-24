import {
  dsTypography,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';
import { AppCard, AppIcon, AppStampIn } from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getResultLabel } from '../data/match-score-selectors';
import type {
  IMatchScore,
  ITournamentMatch,
  TMatchScoreStatus,
  TTournamentStatus,
} from '../types/tournament.types';
import { TournamentStatusLabel } from './TournamentStatusLabel';

// Nhãn trạng thái trận; dùng lại màu của nhãn trạng thái giải
const STATUS_LABELS: Record<
  TMatchScoreStatus,
  { readonly status: TTournamentStatus; readonly label: string }
> = {
  waiting: { status: 'upcoming', label: 'CHƯA ĐẤU' },
  live: { status: 'live', label: 'ĐANG ĐẤU' },
  finished: { status: 'done', label: 'ĐÃ XONG' },
};

export interface IMatchVersusCardProps {
  /** Trận trên lịch; cho tên hai VĐV khi trận chưa đấu nên server chưa trả tên. */
  readonly match: ITournamentMatch | undefined;
  readonly score: IMatchScore | null;
}

/** Thẻ đầu màn điểm: hai VĐV đối đầu; trận đã chốt thì đóng dấu người thắng và ghi cách thắng. */
export function MatchVersusCard({ match, score }: IMatchVersusCardProps) {
  // Trận đã mở thì lấy thông tin server trả kèm điểm, chưa mở thì lấy từ lịch
  const info = score?.match;
  // Tên hạng mục trong bảng điểm chụp lúc mở trận; ban tổ chức đổi tên sau đó thì chỉ lịch có tên mới
  const category = match?.category || info?.category;
  const status = score ? STATUS_LABELS[score.status] : null;

  // Người thắng lấy theo kết quả bàn trọng tài chốt, không so tổng điểm
  const result = score?.result ?? null;
  const resultLabel = result ? getResultLabel(result) : '';

  return (
    <AppCard lapel={false} style={styles.card} testID="match-score-versus">
      <View style={styles.head}>
        <Text style={styles.overline}>
          {info?.round ?? match?.round} · {category}
        </Text>
        {status ? (
          <TournamentStatusLabel label={status.label} status={status.status} />
        ) : null}
      </View>

      <View style={styles.row}>
        <Corner
          club={info?.red.club}
          color={semanticColors.brand.red}
          isWinner={result?.winCorner === 'RED'}
          label="ĐỎ"
          name={info?.red.name || match?.red || ''}
        />
        <Corner
          club={info?.blue.club}
          color={semanticColors.brand.blue}
          isWinner={result?.winCorner === 'BLUE'}
          label="XANH"
          name={info?.blue.name || match?.blue || ''}
        />
      </View>

      {resultLabel ? (
        <Text style={styles.result} testID="match-score-result">
          {resultLabel}
        </Text>
      ) : null}
    </AppCard>
  );
}

interface ICornerProps {
  readonly color: string;
  readonly label: string;
  readonly name: string;
  readonly club?: string;
  readonly isWinner: boolean;
}

/** Nửa thẻ của một góc đấu; người thắng có viền vàng và dấu "THẮNG" đáp xuống. */
function Corner({ color, label, name, club, isWinner }: ICornerProps) {
  return (
    <View style={[styles.corner, isWinner ? styles.cornerWinner : null]}>
      <View style={[styles.cornerBar, { backgroundColor: color }]} />
      <Text style={styles.overline}>{label}</Text>
      <Text style={styles.name}>{name}</Text>
      {club ? <Text style={styles.club}>{club}</Text> : null}
      {isWinner ? (
        <AppStampIn
          delay={200}
          style={styles.stamp}
          testID={`match-score-winner-${label}`}
        >
          <AppIcon
            accessible={false}
            color={semanticColors.text.inverse}
            name="trophyFill"
            size={16}
          />
          <Text style={styles.stampText}>THẮNG</Text>
        </AppStampIn>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 16 },
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  overline: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
    flexShrink: 1,
  },
  row: { flexDirection: 'row', gap: 10 },
  // Viền trong suốt giữ chỗ, để khi có người thắng hai nửa thẻ không bị xê dịch
  corner: {
    borderColor: 'transparent',
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    padding: 10,
  },
  cornerWinner: {
    backgroundColor: semanticColors.background.surfaceElevated,
    borderColor: semanticColors.text.highlight,
  },
  cornerBar: { borderRadius: radius.full, height: 4, marginBottom: 4 },
  name: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  club: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
  },
  stamp: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: semanticColors.text.highlight,
    borderRadius: radius.sm,
    flexDirection: 'row',
    gap: 6,
    marginTop: spacing[4],
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stampText: { ...dsTypography.overline, color: semanticColors.text.inverse },
  result: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.highlight,
    textAlign: 'center',
  },
});
