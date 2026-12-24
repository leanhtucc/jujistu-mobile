/**
 * Màn điểm trực tiếp của một trận: tổng điểm, rồi mỗi hiệp một thẻ, mỗi giám định một dòng.
 * Luồng: MatchScoreScreen (file này) -> useMatchScore -> match-score-service.
 * Không làm ở đây: nối, ngắt và nhận điểm (hook); màn chỉ vẽ lại khi hook có điểm mới.
 */
import {
  dsTypography,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';
import { AppCard, AppHeader } from '@jujistu/ui';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TournamentStatusLabel } from '../components/TournamentStatusLabel';
import { useMatchScore } from '../hooks/use-match-score';
import { useTournamentMatch } from '../hooks/use-tournaments';
import type {
  IMatchScore,
  IRoundScore,
  ITournamentMatch,
  TMatchScoreStatus,
  TTournamentStatus,
} from '../types/tournament.types';

const CONTENT_MAX_WIDTH = 720;

// Nhãn trạng thái trận; dùng lại màu của nhãn trạng thái giải
const STATUS_LABELS: Record<
  TMatchScoreStatus,
  { readonly status: TTournamentStatus; readonly label: string }
> = {
  waiting: { status: 'upcoming', label: 'CHƯA ĐẤU' },
  live: { status: 'live', label: 'ĐANG ĐẤU' },
  finished: { status: 'done', label: 'ĐÃ XONG' },
};

export interface IMatchScoreScreenProps {
  readonly tournamentId: string;
  readonly matchId: number;
  readonly onBack: () => void;
}

/** Tổng điểm của một góc: cộng điểm hiệp của mọi giám định, mọi hiệp. */
function getTotal(
  rounds: readonly IRoundScore[],
  corner: 'red' | 'blue',
): number {
  const judges = rounds.flatMap(round => round.judges);
  return judges.reduce((total, judge) => total + judge[corner].win, 0);
}

/** Câu nhắc dưới thẻ tổng điểm; null khi không có gì cần nói. */
function getNotice(score: IMatchScore | null, isLive: boolean): string | null {
  if (score?.status === 'finished') {
    return null;
  }
  if (!score || !isLive) {
    return 'Đang kết nối để cập nhật điểm…';
  }
  if (score.status === 'waiting') {
    return 'Trận chưa bắt đầu. Khi trận mở, điểm sẽ tự hiện ở đây.';
  }
  return score.rounds.length === 0 ? 'Chưa có hiệp nào được duyệt điểm.' : null;
}

/** Màn điểm trực tiếp của một trận; điểm tự đổi khi bàn trọng tài duyệt hiệp. */
export function MatchScoreScreen({
  tournamentId,
  matchId,
  onBack,
}: IMatchScoreScreenProps) {
  const insets = useSafeAreaInsets();
  const match = useTournamentMatch(tournamentId, matchId);
  const { score, isLive, isUnavailable } = useMatchScore(matchId);
  const notice = getNotice(score, isLive);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Điểm trực tiếp"
      />
      {isUnavailable ? (
        <View style={styles.empty} testID="match-score-unavailable">
          <Text style={styles.emptyTitle}>Không xem được trận này</Text>
          <Text style={styles.notice}>
            Trận không còn trên lịch thi đấu công khai.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 24 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <TotalCard match={match} score={score} />
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          {score?.rounds.map(round => (
            <RoundCard key={round.round} round={round} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

interface ITotalCardProps {
  /** Trận trên lịch; cho tên hai VĐV khi trận chưa đấu nên server chưa trả tên. */
  readonly match: ITournamentMatch | undefined;
  readonly score: IMatchScore | null;
}

/** Thẻ đầu màn: nội dung thi, tên hai VĐV, tổng điểm và người thắng. */
function TotalCard({ match, score }: ITotalCardProps) {
  // Trận đã mở thì lấy thông tin server trả kèm điểm, chưa mở thì lấy từ lịch
  const info = score?.match;
  const redName = info?.red.name || match?.red || '';
  const blueName = info?.blue.name || match?.blue || '';

  // Trận chưa đấu hiện dấu gạch thay vì 0 – 0, để không nhầm là đã đấu
  const hasPoints = score !== null && score.status !== 'waiting';
  const redTotal = hasPoints ? getTotal(score.rounds, 'red') : '–';
  const blueTotal = hasPoints ? getTotal(score.rounds, 'blue') : '–';

  // Người thắng lấy theo kết quả bàn trọng tài chốt, không so tổng điểm
  const winner = score?.result?.winCorner;
  const status = score ? STATUS_LABELS[score.status] : null;

  return (
    <AppCard lapel={false} style={styles.card} testID="match-score-total">
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>
          {info?.round ?? match?.round} · {info?.category ?? match?.category}
        </Text>
        {status ? (
          <TournamentStatusLabel label={status.label} status={status.status} />
        ) : null}
      </View>

      <View style={styles.row}>
        <CornerTotal
          color={semanticColors.brand.red}
          club={info?.red.club}
          label="ĐỎ"
          name={redName}
          total={redTotal}
        />
        <CornerTotal
          color={semanticColors.brand.blue}
          club={info?.blue.club}
          label="XANH"
          name={blueName}
          total={blueTotal}
        />
      </View>

      {winner ? (
        <Text style={styles.winner} testID="match-score-winner">
          Thắng: {winner === 'RED' ? redName : blueName}
        </Text>
      ) : null}
    </AppCard>
  );
}

interface ICornerTotalProps {
  readonly color: string;
  readonly label: string;
  readonly name: string;
  readonly club?: string;
  readonly total: number | string;
}

/** Nửa thẻ của một góc đấu: vạch màu, tên VĐV, đơn vị và tổng điểm. */
function CornerTotal({ color, label, name, club, total }: ICornerTotalProps) {
  return (
    <View style={styles.corner}>
      <View style={[styles.cornerBar, { backgroundColor: color }]} />
      <Text style={styles.cardTitle}>{label}</Text>
      <Text style={styles.name}>{name}</Text>
      {club ? <Text style={styles.club}>{club}</Text> : null}
      <Text
        accessibilityLabel={`Tổng điểm góc ${label.toLowerCase()}: ${total}`}
        style={styles.total}
        testID={`match-score-total-${label}`}
      >
        {total}
      </Text>
    </View>
  );
}

/** Thẻ một hiệp: mỗi giám định một dòng, điểm đỏ bên trái, điểm xanh bên phải. */
function RoundCard({ round }: { readonly round: IRoundScore }) {
  return (
    <AppCard
      lapel={false}
      style={styles.card}
      testID={`match-score-round-${round.round}`}
    >
      <Text style={styles.cardTitle}>HIỆP {round.round}</Text>
      {round.judges.map(({ approved, blue, judge, red }) => (
        <View key={judge} style={styles.judgeRow}>
          <Text style={styles.point}>{approved ? red.win : '–'}</Text>
          <Text style={styles.judge}>
            {approved ? judge : `${judge} · không nộp phiếu`}
          </Text>
          <Text style={styles.point}>{approved ? blue.win : '–'}</Text>
        </View>
      ))}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: {
    alignSelf: 'center',
    gap: 14,
    maxWidth: CONTENT_MAX_WIDTH,
    paddingHorizontal: spacing.gutter,
    paddingTop: 4,
    width: '100%',
  },
  card: { gap: 12, padding: 16 },
  cardHead: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  cardTitle: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
    flexShrink: 1,
  },
  row: { flexDirection: 'row', gap: 16 },
  corner: { flex: 1, gap: 4 },
  cornerBar: { borderRadius: radius.full, height: 4, marginBottom: 4 },
  name: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  club: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
  },
  // Đẩy tổng điểm xuống đáy để hai số thẳng hàng khi tên một bên dài hơn
  total: {
    ...dsTypography.display,
    color: semanticColors.text.primary,
    marginTop: 'auto',
  },
  winner: { ...dsTypography.bodyStrong, color: semanticColors.text.highlight },
  notice: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  judgeRow: {
    alignItems: 'center',
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingTop: 10,
  },
  point: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 18,
    lineHeight: 22,
    textAlign: 'center',
    width: 48,
  },
  judge: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    textAlign: 'center',
  },
  empty: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: { ...dsTypography.title, color: semanticColors.text.primary },
});
