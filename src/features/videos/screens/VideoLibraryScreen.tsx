import { semanticColors } from '@jujistu/shared/theme';
import {
  getResponsiveContentWidth,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { AppHeader } from '@jujistu/ui';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VideoCategoryTabs } from '../components/VideoCategoryTabs';
import { VideoListItem } from '../components/VideoListItem';
import { VideoListState } from '../components/VideoListState';
import { VideoSearchHeader } from '../components/VideoSearchHeader';
import {
  ALL_CATEGORIES,
  filterVideos,
  listVideoCategories,
} from '../data/video-selectors';
import { useVideos } from '../hooks/use-videos';

export interface IVideoLibraryScreenProps {
  readonly onBack: () => void;
  readonly onSelectVideo: (videoId: string) => void;
}

/** Màn thư viện video: header tìm kiếm, tab danh mục và danh sách video; chọn video gọi `onSelectVideo`. */
export function VideoLibraryScreen({
  onBack,
  onSelectVideo,
}: IVideoLibraryScreenProps) {
  const insets = useSafeAreaInsets();
  const responsive = useResponsive();
  const contentWidth = getResponsiveContentWidth(responsive, 0);
  const library = useVideos();
  // State danh mục đang chọn và chế độ tìm kiếm
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);
  const [isSearching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  // Đang tìm kiếm thì tìm trên mọi danh mục theo từ khoá; ngược lại lọc theo tab danh mục
  const videos = useMemo(
    () =>
      isSearching
        ? filterVideos(library.videos, ALL_CATEGORIES, searchQuery)
        : filterVideos(library.videos, activeCategory, ''),
    [activeCategory, isSearching, library.videos, searchQuery],
  );

  // Thoát chế độ tìm kiếm và xoá từ khoá
  const closeSearch = () => {
    setSearching(false);
    setSearchQuery('');
  };

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top }} />
      {/* Chế độ tìm kiếm thay header và tab danh mục bằng ô tìm kiếm */}
      {isSearching ? (
        <VideoSearchHeader
          onBack={closeSearch}
          onChangeText={setSearchQuery}
          value={searchQuery}
        />
      ) : (
        <>
          <AppHeader
            backAccessibilityLabel="Quay lại Home"
            onBackPress={onBack}
            title="Video nổi bật"
            trailingAction={{
              accessibilityLabel: 'Tìm video',
              icon: 'search',
              onPress: () => setSearching(true),
            }}
          />
          <VideoCategoryTabs
            activeCategory={activeCategory}
            categories={listVideoCategories(library.videos)}
            onChange={setActiveCategory}
          />
        </>
      )}

      <FlatList
        contentContainerStyle={
          videos.length === 0 ? styles.emptyContainer : styles.listContent
        }
        data={videos}
        initialNumToRender={3}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <VideoListState
            emptyText="Không tìm thấy video phù hợp."
            isError={library.isError}
            isLoading={library.isLoading}
            onRetry={library.retry}
          />
        }
        maxToRenderPerBatch={4}
        // Khi tìm kiếm hiển thị dạng compact
        renderItem={({ item }) => (
          <VideoListItem
            compact={isSearching}
            item={item}
            onPress={onSelectVideo}
          />
        )}
        removeClippedSubviews
        showsVerticalScrollIndicator={false}
        style={[styles.list, { width: contentWidth }]}
        windowSize={5}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: semanticColors.background.canvasDeep,
  },
  list: {
    alignSelf: 'center',
    width: '100%',
  },
  listContent: {
    paddingBottom: 24,
    gap: 12,
  },
  emptyContainer: {
    flexGrow: 1,
  },
});
