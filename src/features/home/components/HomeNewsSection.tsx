import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppPressable } from '@jujistu/ui';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { IHomeNewsItem } from '../data/home-content';

const FIGMA_SECTION_WIDTH = 360;
const FIGMA_IMAGE_WIDTH = 156;
const FIGMA_IMAGE_HEIGHT = 87;
const FIGMA_CONTENT_GAP = 19;

/** Tính kích thước ảnh và khoảng cách của dòng tin tức từ độ rộng cửa sổ để layout thích ứng phone và tablet (ADR-0010). Tách riêng để unit test không cần render. */
export function resolveHomeNewsGeometry(windowWidth: number) {
  // Mọi kích thước scale theo tỉ lệ section so với thiết kế Figma (rộng 360), tối đa 1.6 lần
  const sectionWidth = Math.min(720, Math.max(0, windowWidth - 30));
  const scale = Math.min(1.6, sectionWidth / FIGMA_SECTION_WIDTH);

  return {
    contentGap: FIGMA_CONTENT_GAP * scale,
    imageHeight: FIGMA_IMAGE_HEIGHT * scale,
    imageWidth: FIGMA_IMAGE_WIDTH * scale,
    scale,
    sectionWidth,
  } as const;
}

export interface IHomeNewsSectionProps {
  readonly news: ReadonlyArray<IHomeNewsItem>;
  readonly onPressAll?: () => void;
  readonly onPressItem?: (item: IHomeNewsItem) => void;
}

/** Danh sách tin tức; link "xem tất cả" chỉ hiện khi có `onPressAll`. */
export function HomeNewsSection({
  news,
  onPressAll,
  onPressItem,
}: IHomeNewsSectionProps) {
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tin tức</Text>
        {onPressAll ? (
          <AppPressable
            accessibilityLabel="Xem tất cả tin tức"
            accessibilityRole="button"
            onPress={onPressAll}
          >
            <Text style={styles.viewAllText}>XEM TẤT CẢ</Text>
          </AppPressable>
        ) : null}
      </View>

      {/* Các tin xếp dọc, kẻ đường phân cách trừ tin cuối */}
      <View style={styles.itemsList}>
        {news.map((item, index) => {
          const isLast = index === news.length - 1;
          return (
            <AppPressable
              accessibilityLabel={`${item.category}: ${item.title}`}
              accessibilityRole="button"
              key={item.id}
              onPress={() => onPressItem?.(item)}
              style={({ pressed }) => [
                styles.itemRow,
                !isLast && styles.itemBorderBottom,
                pressed && styles.itemPressed,
              ]}
            >
              <View style={styles.thumbnailContainer}>
                <Image
                  resizeMode="cover"
                  source={item.image}
                  style={styles.thumbnailImage}
                />
              </View>

              <View style={styles.infoCol}>
                <Text style={styles.categoryOverline}>{item.category}</Text>
                <Text numberOfLines={2} style={styles.newsTitle}>
                  {item.title}
                </Text>
                <Text style={styles.dateText}>{item.date}</Text>
              </View>
            </AppPressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: 16,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  headerTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  viewAllText: {
    color: semanticColors.text.accent,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 11,
    letterSpacing: 1,
  },
  itemsList: {
    gap: 0,
  },
  itemRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  itemBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: semanticColors.stitch.color,
    borderStyle: 'dashed',
  },
  itemPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  thumbnailContainer: {
    width: 92,
    height: 68,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 4,
    minWidth: 0,
  },
  categoryOverline: {
    color: semanticColors.text.highlight,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  newsTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 14,
    lineHeight: 18,
  },
  dateText: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.medium,
    fontSize: 11,
  },
});
