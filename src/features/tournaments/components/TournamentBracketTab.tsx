/**
 * Tab Nhánh đấu: chọn hạng mục rồi xem các vòng từ vòng đầu tới chung kết, mỗi trận một thẻ.
 * Luồng: TournamentDetailScreen -> tab này; dữ liệu do useTournamentBracket đưa vào.
 */
import {
  dsTypography,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';
import { AppBottomSheet, AppButton, AppPressable } from '@jujistu/ui';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { IUseTournamentBracketResult } from '../hooks/use-tournament-bracket';
import type {
  IBracketMatch,
  IBracketRound,
  IBracketSide,
} from '../types/tournament.types';

export interface ITournamentBracketTabProps
  extends IUseTournamentBracketResult {
  /** Mở màn điểm trực tiếp của trận đang đấu. */
  readonly onPressMatch?: (matchId: number) => void;
}

/** Tab sơ đồ thi đấu của một hạng mục, kèm bảng đổi hạng mục khi giải có nhiều sơ đồ. */
export function TournamentBracketTab({
  categories,
  category,
  selectCategory,
  bracket,
  isError,
  retry,
  onPressMatch,
}: ITournamentBracketTabProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  return (
    <View style={styles.root} testID="tournament-bracket-tab">
      <View style={styles.head}>
        <Text accessibilityRole="header" style={styles.category}>
          {category?.name}
        </Text>
        {categories.length > 1 ? (
          <AppPressable
            accessibilityRole="button"
            onPress={() => setIsPickerOpen(true)}
            style={styles.change}
            testID="bracket-change-category"
          >
            <Text style={styles.changeText}>Đổi hạng mục</Text>
          </AppPressable>
        ) : null}
      </View>

      {/* Đã có sơ đồ thì vẫn hiện bản cũ khi lần tải lại bị lỗi */}
      {bracket ? (
        bracket.rounds.map(round => (
          <Round key={round.label} onPressMatch={onPressMatch} round={round} />
        ))
      ) : bracket === null ? (
        <Text style={styles.note} testID="bracket-empty">
          Hạng mục này chưa có sơ đồ.
        </Text>
      ) : isError ? (
        <View style={styles.error} testID="bracket-error">
          <Text style={styles.note}>Không tải được sơ đồ nhánh đấu</Text>
          <AppButton label="Thử lại" onPress={retry} size="md" />
        </View>
      ) : (
        <ActivityIndicator
          accessibilityLabel="Đang tải sơ đồ"
          color={semanticColors.text.accent}
          testID="bracket-loading"
        />
      )}

      <AppBottomSheet
        onClose={() => setIsPickerOpen(false)}
        testID="bracket-category-sheet"
        title="Chọn hạng mục"
        visible={isPickerOpen}
      >
        <ScrollView style={styles.options}>
          {categories.map(({ id, name }) => {
            const selected = id === category?.id;
            return (
              <AppPressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={id}
                onPress={() => {
                  selectCategory(id);
                  setIsPickerOpen(false);
                }}
                style={styles.option}
                testID={`bracket-category-${id}`}
              >
                <Text style={[styles.name, selected && styles.selected]}>
                  {name}
                </Text>
              </AppPressable>
            );
          })}
        </ScrollView>
      </AppBottomSheet>
    </View>
  );
}

interface IRoundProps {
  readonly round: IBracketRound;
  readonly onPressMatch?: (matchId: number) => void;
}

/** Một vòng: các trận thật, rồi một dòng gom những người được miễn đấu. */
function Round({ round, onPressMatch }: IRoundProps) {
  // Vòng đầu có thể tới 7 trên 8 trận là miễn đấu nên gom lại, không vẽ thẻ rỗng
  const byes = round.matches.filter(match => match.status === 'bye');
  const isFinal = round.label === 'Chung kết';

  return (
    <View style={styles.round} testID={`bracket-round-${round.label}`}>
      <Text style={[styles.roundLabel, isFinal && styles.finalLabel]}>
        {round.label}
      </Text>
      {round.matches.map(match =>
        match.status === 'bye' ? null : (
          <MatchCard key={match.id} match={match} onPress={onPressMatch} />
        ),
      )}
      {byes.length > 0 ? (
        <Text style={styles.note} testID={`bracket-byes-${round.label}`}>
          Miễn đấu, vào thẳng vòng sau:{' '}
          {byes.map(match => match.red.name).join(', ')}
        </Text>
      ) : null}
    </View>
  );
}

interface IMatchCardProps {
  readonly match: IBracketMatch;
  readonly onPress?: (matchId: number) => void;
}

/** Chữ bên phải đầu thẻ: đang đấu, cách thắng, hoặc chưa đấu. */
function getMatchLabel({ status, resultText }: IBracketMatch): string {
  if (status === 'live') {
    return 'ĐANG ĐẤU · Xem điểm ›';
  }
  return status === 'finished' ? resultText : 'CHƯA ĐẤU';
}

/** Thẻ một trận; chỉ trận đang đấu bấm được để xem điểm trực tiếp. */
function MatchCard({ match, onPress }: IMatchCardProps) {
  const isLive = match.status === 'live';

  return (
    <AppPressable
      accessibilityRole={isLive ? 'button' : 'text'}
      disabled={!isLive}
      onPress={() => onPress?.(match.id)}
      style={[styles.card, isLive && styles.cardLive]}
      testID={`bracket-match-${match.id}`}
    >
      <View style={styles.cardHead}>
        <Text style={styles.meta}>
          {match.bout === null ? 'Chưa có số trận' : `Trận ${match.bout}`}
        </Text>
        <Text style={[styles.meta, isLive && styles.metaLive]}>
          {getMatchLabel(match)}
        </Text>
      </View>
      <Side color={semanticColors.brand.red} side={match.red} />
      <Side color={semanticColors.brand.blue} side={match.blue} />
    </AppPressable>
  );
}

interface ISideProps {
  readonly color: string;
  readonly side: IBracketSide;
}

/** Một góc: vạch màu, tên, đơn vị; người thắng in đậm kèm chữ THẮNG. */
function Side({ color, side }: ISideProps) {
  return (
    <View style={styles.side}>
      <View style={[styles.sideBar, { backgroundColor: color }]} />
      <View style={styles.sideText}>
        <Text
          style={[
            styles.name,
            side.isWinner && styles.winnerName,
            !side.isKnown && styles.unknownName,
          ]}
        >
          {side.name}
        </Text>
        {side.club ? <Text style={styles.club}>{side.club}</Text> : null}
      </View>
      {side.isWinner ? <Text style={styles.winner}>THẮNG</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 18 },
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  category: {
    ...dsTypography.title,
    color: semanticColors.text.primary,
    flex: 1,
  },
  change: { justifyContent: 'center', minHeight: 44 },
  changeText: { ...dsTypography.body, color: semanticColors.text.accent },
  round: { gap: 10 },
  roundLabel: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
    textTransform: 'uppercase',
  },
  finalLabel: { color: semanticColors.text.highlight },
  card: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardLive: { borderColor: semanticColors.border.accent },
  cardHead: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  meta: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  metaLive: { color: semanticColors.text.live },
  side: {
    alignItems: 'center',
    borderTopColor: semanticColors.border.subtle,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingRight: 14,
  },
  sideBar: { alignSelf: 'stretch', width: 4 },
  sideText: { flex: 1, paddingVertical: 9 },
  name: { ...dsTypography.body, color: semanticColors.text.secondary },
  winnerName: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
  },
  unknownName: { color: semanticColors.text.tertiary },
  club: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
  },
  winner: { ...dsTypography.overline, color: semanticColors.text.accent },
  note: { ...dsTypography.body, color: semanticColors.text.tertiary },
  error: { alignItems: 'center', gap: 12, paddingVertical: spacing.gutter },
  options: { maxHeight: 420 },
  option: {
    borderTopColor: semanticColors.border.subtle,
    borderTopWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingVertical: 8,
  },
  selected: { ...dsTypography.bodyStrong, color: semanticColors.text.accent },
});
