/**
 * Màn điểm trực tiếp của một trận: hai VĐV và người thắng, điểm từng hiệp, tổng điểm ở cuối.
 * Luồng: MatchScoreScreen (file này) -> useMatchScore -> match-score-service.
 * Không làm ở đây: nối, ngắt và nhận điểm (hook); màn chỉ vẽ lại khi hook có điểm mới.
 */
import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppHeader } from '@jujistu/ui';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MatchRoundCard } from '../components/MatchRoundCard';
import { MatchTotalCard } from '../components/MatchTotalCard';
import { MatchVersusCard } from '../components/MatchVersusCard';
import { useMatchScore } from '../hooks/use-match-score';
import { useTournamentMatch } from '../hooks/use-tournaments';
import type { IMatchScore } from '../types/tournament.types';

const CONTENT_MAX_WIDTH = 720;

export interface IMatchScoreScreenProps {
  readonly tournamentId: string;
  readonly matchId: number;
  readonly onBack: () => void;
}

/** Câu nhắc dưới thẻ hai VĐV; null khi không có gì cần nói. */
function getNotice(score: IMatchScore | null, isLive: boolean): string | null {
  const hasRounds = score !== null && score.rounds.length > 0;
  if (score?.status === 'finished') {
    return hasRounds
      ? null
      : 'Trận kết thúc trước khi có hiệp nào được duyệt điểm.';
  }
  if (!score || !isLive) {
    return 'Đang kết nối để cập nhật điểm…';
  }
  if (score.status === 'waiting') {
    return 'Trận chưa bắt đầu. Khi trận mở, điểm sẽ tự hiện ở đây.';
  }
  return hasRounds ? null : 'Chưa có hiệp nào được duyệt điểm.';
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
  const rounds = score?.rounds ?? [];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title={score?.status === 'finished' ? 'Kết quả trận' : 'Điểm trực tiếp'}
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
          <MatchVersusCard match={match} score={score} />
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          {rounds.map(round => (
            <MatchRoundCard key={round.round} round={round} />
          ))}
          <MatchTotalCard rounds={rounds} />
        </ScrollView>
      )}
    </View>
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
  notice: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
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
