import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import {
  AppButton,
  AppChip,
  AppHeader,
  AppScreenHero,
  AppTopInset,
} from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { TournamentListItem } from '../components/TournamentListItem';
import { useTournamentList } from '../hooks/use-tournament-list';

const CONTENT_MAX_WIDTH = 720;

export interface ITournamentListScreenProps {
  readonly onSelectTournament?: (tournamentId: string) => void;
  readonly onBack?: () => void;
}

/** Màn danh sách giải đấu lọc theo cấp giải; chọn một giải thì báo ra ngoài qua `onSelectTournament`. */
export function TournamentListScreen({
  onSelectTournament,
  onBack,
}: ITournamentListScreenProps) {
  const {
    levels,
    activeLevel,
    selectLevel,
    sections,
    isLoading,
    isError,
    retry,
  } = useTournamentList();

  return (
    <View style={styles.root}>
      <AppTopInset
        color={onBack ? semanticColors.background.canvas : undefined}
      />
      {onBack ? (
        <AppHeader
          backAccessibilityLabel="Quay lại"
          onBackPress={onBack}
          title="Giải đấu"
        />
      ) : null}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="tournament-list-scroll"
      >
        <AppScreenHero overline="LỊCH GIẢI · MÙA 2026" title="Giải đấu" />
        <View style={styles.column}>
          <ScrollView
            contentContainerStyle={styles.chips}
            horizontal // Cuộn ngang để chọn cấp giải
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
          >
            {levels.map(level => (
              <AppChip
                key={level}
                label={level}
                onPress={() => selectLevel(level)}
                selected={level === activeLevel}
                testID={`tournament-level-${level}`}
              />
            ))}
          </ScrollView>

          {sections.map(section => (
            <View
              key={section.status}
              style={styles.section}
              testID={`tournament-section-${section.status}`}
            >
              <View style={styles.sectionHead}>
                <Text
                  style={[
                    styles.sectionTitle,
                    {
                      color:
                        section.status === 'live'
                          ? semanticColors.text.live
                          : semanticColors.text.tertiary,
                    },
                  ]}
                >
                  {section.title}
                </Text>
                <Text style={styles.sectionCount}>{section.countLabel}</Text>
              </View>
              {section.items.map(entry => (
                <TournamentListItem
                  entry={entry}
                  key={entry.tournament.id}
                  onPress={onSelectTournament}
                />
              ))}
            </View>
          ))}

          {isLoading ? (
            <ActivityIndicator
              accessibilityLabel="Đang tải giải đấu"
              color={semanticColors.text.accent}
              testID="tournament-loading"
            />
          ) : null}
          {isError ? (
            <View style={styles.state} testID="tournament-error">
              <Text style={styles.footnote}>Không tải được danh sách giải</Text>
              <AppButton label="Thử lại" onPress={retry} size="md" />
            </View>
          ) : null}
          {!isLoading && !isError && sections.length === 0 ? (
            <Text style={styles.footnote} testID="tournament-empty">
              Chưa có giải đấu nào.
            </Text>
          ) : null}

          <Text style={styles.footnote}>
            Lịch giải được cập nhật từ hệ thống quản trị nội dung.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: { alignItems: 'center', gap: 16, paddingBottom: 24 },
  column: { gap: 18, maxWidth: CONTENT_MAX_WIDTH, width: '100%' },
  chipScroll: { flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: spacing.gutter, paddingVertical: 2 },
  section: { gap: 10, paddingHorizontal: spacing.gutter },
  sectionHead: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: dsTypography.overline,
  sectionCount: {
    ...dsTypography.counter,
    color: semanticColors.text.tertiary,
  },
  state: { gap: 12, paddingHorizontal: spacing.gutter },
  footnote: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
    paddingHorizontal: spacing.gutter,
  },
});
