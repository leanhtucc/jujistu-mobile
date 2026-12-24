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
import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';

import { AthleteListRow } from '../components/AthleteListRow';
import { AthleteSpotlightCard } from '../components/AthleteSpotlightCard';
import { useAthleteList } from '../hooks/use-athlete-list';
import type { IAthleteSummary } from '../types/athlete.types';

const CONTENT_MAX_WIDTH = 720;
// Số dòng dựng ở lần render đầu: đủ lấp một màn hình phone
const INITIAL_ROWS = 10;

const athleteKey = (athlete: IAthleteSummary) => athlete.id;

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
  const { openAthlete } = list;

  // Callback ổn định để các dòng đã memo không render lại
  const handlePressAthlete = useCallback(
    (athlete: IAthleteSummary) => openAthlete(athlete, onSelectAthlete),
    [onSelectAthlete, openAthlete],
  );
  const renderAthlete = useCallback<ListRenderItem<IAthleteSummary>>(
    ({ item }) => (
      <View style={[styles.column, styles.gutter]}>
        <AthleteListRow athlete={item} onPress={handlePressAthlete} />
      </View>
    ),
    [handlePressAthlete],
  );

  // Phần đầu cuộn cùng danh sách. Truyền dạng element, không phải component, để ô tìm kiếm không mất focus
  const header = (
    <View style={styles.header}>
      <AppScreenHero overline="HỒ SƠ & HÀNH TRÌNH" title="Vận động viên" />
      <View style={[styles.column, styles.headerColumn]}>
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
          keyboardShouldPersistTaps="handled"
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
              onPress={handlePressAthlete}
              teaser={list.spotlightTeaser}
            />
          </View>
        ) : null}

        <View style={[styles.gutter, styles.listHead]}>
          <Text style={styles.listTitle}>{list.listTitle}</Text>
          <Text style={styles.listCount}>{list.countLabel}</Text>
        </View>
      </View>
    </View>
  );

  // Trạng thái đang tải (trang đầu hoặc trang kế), lỗi hoặc rỗng nằm dưới danh sách
  const footer = (
    <View style={[styles.column, styles.gutter]}>
      {list.isLoading || list.isLoadingMore ? (
        <ActivityIndicator
          accessibilityLabel="Đang tải vận động viên"
          color={semanticColors.text.accent}
          testID="athlete-loading"
        />
      ) : null}
      {list.isError ? (
        <View style={styles.empty} testID="athlete-error">
          <Text style={styles.emptyText}>Không tải được danh sách VĐV</Text>
          <AppButton label="Thử lại" onPress={list.retry} size="md" />
        </View>
      ) : null}
      {list.isEmpty ? (
        <View style={styles.empty} testID="athlete-empty">
          <Text style={styles.emptyText}>Không tìm thấy VĐV phù hợp</Text>
        </View>
      ) : null}
    </View>
  );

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
      <FlatList
        contentContainerStyle={styles.content}
        data={list.athletes}
        initialNumToRender={INITIAL_ROWS}
        keyboardShouldPersistTaps="handled"
        keyExtractor={athleteKey}
        ListFooterComponent={footer}
        ListHeaderComponent={header}
        // Còn nửa màn hình nữa là hết thì tải trang kế
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.5}
        renderItem={renderAthlete}
        showsVerticalScrollIndicator={false}
        testID="athlete-list-scroll"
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
  header: { gap: 16 },
  column: {
    alignSelf: 'center',
    maxWidth: CONTENT_MAX_WIDTH,
    width: '100%',
  },
  headerColumn: { gap: 18 },
  gutter: { paddingHorizontal: spacing.gutter },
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
