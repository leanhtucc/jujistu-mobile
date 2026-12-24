import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppChip, AppHeader, AppPressable } from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TournamentBracketTab } from '../components/TournamentBracketTab';
import { TournamentHeroCard } from '../components/TournamentHeroCard';
import { TournamentInfoCard } from '../components/TournamentInfoCard';
import { TournamentMedalTableTab } from '../components/TournamentMedalTableTab';
import { TournamentResultsTab } from '../components/TournamentResultsTab';
import { TournamentScheduleTab } from '../components/TournamentScheduleTab';
import { useTournamentDetail } from '../hooks/use-tournament-detail';
import type { TTournamentDetailTab } from '../types/tournament.types';

const CONTENT_MAX_WIDTH = 720;

/** Nút theo dõi giải để nhận thông báo đẩy; trạng thái và việc đăng ký do app shell nối vào. */
export interface ITournamentFollow {
  readonly isFollowing: boolean;
  /** Hệ điều hành đang chặn thông báo của ứng dụng. */
  readonly isBlocked: boolean;
  readonly onToggle: () => void;
}

export interface ITournamentDetailScreenProps {
  readonly tournamentId: string;
  /** Tab mở sẵn; tab đó chưa có dữ liệu thì hiện tab đầu tiên có dữ liệu. */
  readonly initialTab?: TTournamentDetailTab;
  readonly onBack: () => void;
  readonly onPressAthlete?: (athleteId: string) => void;
  /** Mở màn điểm của trận được bấm trên lịch hoặc trên sơ đồ. */
  readonly onPressMatch?: (matchId: number) => void;
  /** Mở luồng xem trực tiếp hoặc video phát lại. */
  readonly onPressWatch?: () => void;
  /** Không truyền khi máy không nhận được thông báo đẩy, lúc đó ẩn nút theo dõi. */
  readonly follow?: ITournamentFollow;
}

/** Màn chi tiết một giải đấu: hero, thông tin và các tab (lịch thi đấu, kết quả, tổng sắp, nhánh đấu); có nút hành động chính ở chân màn. */
export function TournamentDetailScreen({
  tournamentId,
  initialTab,
  onBack,
  onPressAthlete,
  onPressMatch,
  onPressWatch,
  follow,
}: ITournamentDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const detail = useTournamentDetail({ tournamentId, initialTab });
  const { tournament, watchLabel } = detail;
  // Giải đã xong hầu như không còn tin mới nên chỉ giữ nút để bỏ theo dõi
  const shownFollow =
    detail.status !== 'done' || follow?.isFollowing ? follow : undefined;
  const followLabel = shownFollow?.isFollowing
    ? 'Đang theo dõi'
    : 'Theo dõi giải';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title={tournament?.shortName ?? 'Chi tiết giải đấu'}
      />

      {/* Không có giải thì hiện trạng thái rỗng; ngược lại hiện nội dung và nút hành động */}
      {tournament === null && detail.isLoading ? (
        <View style={styles.empty} testID="tournament-loading">
          <ActivityIndicator
            accessibilityLabel="Đang tải giải đấu"
            color={semanticColors.text.accent}
          />
        </View>
      ) : tournament === null && detail.isError ? (
        <View style={styles.empty} testID="tournament-error">
          <Text style={styles.emptyTitle}>Không tải được giải đấu</Text>
          <AppButton label="Thử lại" onPress={detail.retry} size="md" />
        </View>
      ) : tournament === null ? (
        <View style={styles.empty} testID="tournament-not-found">
          <Text style={styles.emptyTitle}>Không tìm thấy giải đấu</Text>
          <Text style={styles.emptyBody}>
            Giải này có thể đã bị gỡ khỏi lịch giải.
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.column}>
              <View style={styles.gutter}>
                <TournamentHeroCard
                  dateRange={detail.dateRange}
                  status={detail.status}
                  statusLabel={detail.statusLabel}
                  tournament={tournament}
                />
              </View>

              {/* Có lịch hoặc kết quả thì hiện chip tab; chưa có gì thì chỉ hiện thẻ thông tin và ghi chú */}
              {detail.hasTabs ? (
                <>
                  <ScrollView
                    contentContainerStyle={styles.chips}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.chipScroll}
                  >
                    {detail.tabs.map(tab => (
                      <AppChip
                        key={tab}
                        label={tab}
                        onPress={() => detail.selectTab(tab)}
                        selected={tab === detail.activeTab}
                        testID={`tournament-tab-${tab}`}
                      />
                    ))}
                  </ScrollView>

                  <View style={styles.gutter}>
                    {detail.activeTab === 'Lịch thi đấu' ? (
                      <TournamentScheduleTab
                        activeDay={detail.activeDay}
                        days={detail.days}
                        onPressAthlete={onPressAthlete}
                        onPressMatch={onPressMatch}
                        onPressWatch={onPressWatch}
                        onSelectDay={detail.selectDay}
                        sessions={detail.sessions}
                        todayIndex={detail.todayIndex}
                      />
                    ) : null}
                    {detail.activeTab === 'Kết quả' ? (
                      <TournamentResultsTab
                        onPressAthlete={onPressAthlete}
                        results={detail.results}
                      />
                    ) : null}
                    {detail.activeTab === 'Tổng sắp' ? (
                      <TournamentMedalTableTab rows={detail.medalTable} />
                    ) : null}
                    {detail.activeTab === 'Nhánh đấu' ? (
                      <TournamentBracketTab
                        {...detail.bracket}
                        onPressMatch={onPressMatch}
                      />
                    ) : null}
                  </View>
                </>
              ) : (
                <View style={styles.gutter}>
                  <TournamentInfoCard
                    note={detail.briefNote}
                    rows={detail.infoRows}
                  />
                </View>
              )}
            </View>
          </ScrollView>

          {shownFollow || watchLabel ? (
            <View
              style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}
              testID="tournament-cta"
            >
              {shownFollow?.isBlocked ? (
                <AppPressable
                  accessibilityRole="button"
                  onPress={() => {
                    Linking.openSettings().catch(() => undefined);
                  }}
                  testID="tournament-open-settings"
                >
                  <Text style={styles.blocked}>
                    Máy đang chặn thông báo của ứng dụng. Bấm để mở Cài đặt và
                    cho phép.
                  </Text>
                </AppPressable>
              ) : null}
              {shownFollow ? (
                <AppButton
                  accessibilityLabel={followLabel}
                  beltTip={!watchLabel}
                  icon={
                    shownFollow.isFollowing ? 'bellRinging' : 'bellPhosphor'
                  }
                  iconPosition="trailing"
                  label={followLabel}
                  onPress={shownFollow.onToggle}
                  size="lg"
                  // Có nút xem video thì nút theo dõi là phụ
                  variant={watchLabel ? 'secondaryDark' : 'primary'}
                />
              ) : null}
              {watchLabel ? (
                <AppButton
                  accessibilityLabel={watchLabel}
                  beltTip
                  icon="youtubeLogo"
                  iconPosition="trailing"
                  label={watchLabel}
                  onPress={() => onPressWatch?.()}
                  size="lg"
                />
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: { alignItems: 'center', paddingBottom: 24, paddingTop: 4 },
  column: { gap: 18, maxWidth: CONTENT_MAX_WIDTH, width: '100%' },
  gutter: { paddingHorizontal: spacing.gutter },
  chipScroll: { flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: spacing.gutter, paddingVertical: 2 },
  footer: {
    backgroundColor: semanticColors.background.canvas,
    gap: 10,
    paddingHorizontal: spacing.gutter,
    paddingTop: 12,
  },
  blocked: { ...dsTypography.body, color: semanticColors.text.accent },
  empty: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: { ...dsTypography.title, color: semanticColors.text.primary },
  emptyBody: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    textAlign: 'center',
  },
});
