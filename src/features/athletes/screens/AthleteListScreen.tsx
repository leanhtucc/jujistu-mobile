import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import {
  AppButton,
  AppChip,
  AppHeader,
  AppInputField,
  AppScreenHero,
  AppToast,
  AppTopInset,
} from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AthleteListRow } from '../components/AthleteListRow';
import { AthleteSpotlightCard } from '../components/AthleteSpotlightCard';
import { useAthleteList } from '../hooks/use-athlete-list';

const CONTENT_MAX_WIDTH = 720;

// Đủ kín màn hình lúc mới mở; mỗi lần vuốt thêm cũng vẽ chừng này dòng
const INITIAL_ROWS = 12;

export interface IAthleteListScreenProps {
  readonly onSelectAthlete?: (athleteId: string) => void;
  readonly onBack?: () => void;
}

/** Màn danh sách VĐV có ô tìm kiếm và chip lọc nội dung thi; chọn VĐV thì báo ra ngoài qua `onSelectAthlete`. */
export function AthleteListScreen({
  onSelectAthlete,
  onBack,
}: IAthleteListScreenProps) {
  const list = useAthleteList();

  return (
    <View style={styles.root}>
      <AppTopInset
        color={onBack ? semanticColors.background.canvas : undefined}
      />
      {onBack ? (
        <AppHeader
          backAccessibilityLabel="Quay lại"
          onBackPress={onBack}
          title="Vận động viên"
        />
      ) : null}
      {/* FlatList chỉ vẽ các dòng quanh chỗ đang xem, vuốt tới đâu vẽ thêm tới đó */}
      <FlatList
        contentContainerStyle={styles.content}
        data={list.athletes}
        initialNumToRender={INITIAL_ROWS}
        keyboardShouldPersistTaps="handled"
        keyExtractor={athlete => athlete.id}
        ListFooterComponent={
          <View style={styles.row}>
            {list.isLoading || list.isLoadingMore ? (
              <ActivityIndicator
                accessibilityLabel="Đang tải vận động viên"
                color={semanticColors.text.accent}
                testID="athlete-loading"
              />
            ) : null}
            {list.isError ? (
              <View style={styles.empty} testID="athlete-error">
                <Text style={styles.emptyText}>
                  Không tải được danh sách VĐV
                </Text>
                <AppButton label="Thử lại" onPress={list.retry} size="md" />
              </View>
            ) : null}
            {list.isEmpty ? (
              <View style={styles.empty} testID="athlete-empty">
                <Text style={styles.emptyText}>Không tìm thấy VĐV phù hợp</Text>
              </View>
            ) : null}
          </View>
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <AppScreenHero
              overline="HỒ SƠ & HÀNH TRÌNH"
              title="Vận động viên"
            />
            <View style={styles.column}>
              <View style={styles.gutter}>
                <AppInputField
                  accessibilityLabel="Tìm vận động viên hoặc đoàn"
                  autoCapitalize="none"
                  leadingIcon="search"
                  onChangeText={list.setQuery}
                  placeholder="Tìm VĐV, đoàn…"
                  size="md"
                  value={list.query}
                />
              </View>

              <ScrollView
                contentContainerStyle={styles.chips}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipScroll}
              >
                {list.disciplines.map(discipline => (
                  <AppChip
                    key={discipline.code}
                    label={discipline.label}
                    onPress={() => list.selectDiscipline(discipline)}
                    selected={discipline.code === list.activeDiscipline.code}
                    testID={`athlete-discipline-${discipline.label}`}
                  />
                ))}
              </ScrollView>

              {/* Thẻ VĐV nổi bật chỉ có khi không tìm kiếm hay lọc */}
              {list.spotlight ? (
                <View style={styles.gutter}>
                  <AthleteSpotlightCard
                    athlete={list.spotlight}
                    onPress={athlete =>
                      list.openAthlete(athlete, onSelectAthlete)
                    }
                    teaser={list.spotlightTeaser}
                  />
                </View>
              ) : null}

              <View style={styles.gutter}>
                <View style={styles.listHead}>
                  <Text style={styles.listTitle}>{list.listTitle}</Text>
                  <Text style={styles.listCount}>{list.countLabel}</Text>
                </View>
              </View>
            </View>
          </View>
        }
        maxToRenderPerBatch={INITIAL_ROWS}
        // Còn nửa màn hình nữa là hết thì tải trang kế
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.5}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <AthleteListRow
              athlete={item}
              onPress={athlete => list.openAthlete(athlete, onSelectAthlete)}
            />
          </View>
        )}
        showsVerticalScrollIndicator={false}
        testID="athlete-list-scroll"
        windowSize={7}
      />

      {/* Thông báo tạm khi VĐV chưa có hồ sơ hành trình */}
      {list.notice ? (
        <View pointerEvents="none" style={styles.toast} testID="athlete-notice">
          <AppToast
            message={list.notice}
            status="neutral"
            styleVariant="style2"
            visible
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: { paddingBottom: 24 },
  header: { alignItems: 'center', gap: 16 },
  column: { gap: 18, maxWidth: CONTENT_MAX_WIDTH, width: '100%' },
  gutter: { paddingHorizontal: spacing.gutter },
  row: {
    alignSelf: 'center',
    maxWidth: CONTENT_MAX_WIDTH,
    paddingHorizontal: spacing.gutter,
    width: '100%',
  },
  chipScroll: { flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: spacing.gutter, paddingVertical: 2 },
  listHead: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  listTitle: { ...dsTypography.overline, color: semanticColors.text.tertiary },
  listCount: { ...dsTypography.counter, color: semanticColors.text.tertiary },
  empty: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surface,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 36,
  },
  emptyText: { ...dsTypography.body, color: semanticColors.text.secondary },
  toast: {
    bottom: 16,
    left: spacing.gutter,
    position: 'absolute',
    right: spacing.gutter,
  },
});
