import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppIcon, AppPressable } from '@jujistu/ui';
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { IHomeVideoItem } from '../data/home-content';

const FIGMA_SECTION_WIDTH = 364;
const VIDEO_WIDTH = 166;
const VIDEO_HEIGHT = 92;
const VIDEO_GAP = 19;

/** Tính kích thước card video nổi bật (hai card mỗi hàng) từ độ rộng cửa sổ để layout thích ứng phone và tablet (ADR-0010). Tách riêng để unit test không cần render. */
export function resolveHomeFeaturedVideoGeometry(windowWidth: number) {
  // Section rộng bằng cửa sổ trừ lề (tối đa 720); scale so với thiết kế Figma (rộng 364) tối đa 1.5 lần,
  // khoảng cách card scale theo và bị chặn trong 12-28, hai card chia đều phần còn lại
  const sectionWidth = Math.min(720, Math.max(0, windowWidth - 26));
  const scale = Math.min(1.5, sectionWidth / FIGMA_SECTION_WIDTH);
  const cardGap = Math.min(28, Math.max(12, VIDEO_GAP * scale));
  const cardWidth = (sectionWidth - cardGap) / 2;

  return {
    cardGap,
    cardHeight: cardWidth * (VIDEO_HEIGHT / VIDEO_WIDTH),
    cardWidth,
    scale,
    sectionWidth,
  } as const;
}

export interface IHomeFeaturedVideoSectionProps {
  readonly items: ReadonlyArray<IHomeVideoItem>;
  readonly onPressAll?: () => void;
  readonly onPressItem?: (item: IHomeVideoItem) => void;
}

/** Hàng video nổi bật, có link "xem tất cả"; bấm card gọi `onPressItem`. */
export function HomeFeaturedVideoSection({
  items,
  onPressAll,
  onPressItem,
}: IHomeFeaturedVideoSectionProps) {
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Phát lại & highlight</Text>
        <AppPressable
          accessibilityLabel="Xem tất cả trên YouTube"
          accessibilityRole="button"
          onPress={onPressAll}
          style={styles.youtubeBadge}
        >
          <AppIcon color={semanticColors.status.live} name="play" size={12} />
          <Text style={styles.youtubeText}>YOUTUBE</Text>
        </AppPressable>
      </View>

      {/* Danh sách video cuộn ngang */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {items.map(item => (
          <AppPressable
            accessibilityLabel={item.title}
            accessibilityRole="button"
            key={item.id}
            onPress={() => onPressItem?.(item)}
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
          >
            <View style={styles.thumbnailContainer}>
              <Image
                resizeMode="cover"
                source={item.image}
                style={styles.thumbnailImage}
              />
              <View style={styles.darkScrim} />

              {/* Nút play kiểu kính mờ ở giữa thumbnail */}
              <View style={styles.playButtonCircle}>
                <AppIcon
                  color={semanticColors.text.primary}
                  name="play"
                  size={18}
                />
              </View>
            </View>

            <View style={styles.infoCol}>
              <Text numberOfLines={2} style={styles.videoTitle}>
                {item.title}
              </Text>
              {item.meta && (
                <Text numberOfLines={1} style={styles.videoMeta}>
                  {item.meta}
                </Text>
              )}
            </View>
          </AppPressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  youtubeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  youtubeText: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    width: 224,
    gap: 8,
  },
  cardPressed: {
    opacity: 0.85,
  },
  thumbnailContainer: {
    height: 126,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  darkScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: semanticColors.background.glass,
  },
  playButtonCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 44,
    height: 44,
    marginLeft: -22,
    marginTop: -22,
    borderRadius: 22,
    backgroundColor: semanticColors.background.glass,
    borderWidth: 1,
    borderColor: semanticColors.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    gap: 4,
  },
  videoTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  videoMeta: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.medium,
    fontSize: 11,
  },
});
