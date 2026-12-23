import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import {
  AppIcon,
  AppMedal,
  AppPressable,
  AppRibbonBar,
  medalForRank,
} from '@jujistu/ui';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { IHomeRecentRecap, IStandingRow } from '../data/home-content';

export interface IHomeRecentRecapCardProps {
  readonly recap: IHomeRecentRecap;
  readonly onPressResults?: (recap: IHomeRecentRecap) => void;
}

/** Câu đọc của một dòng bảng huy chương, vì cả card là một nút nên trình đọc không vào từng ô. */
function standingLabel(row: IStandingRow): string {
  return `Hạng ${row.rank} ${row.team}, ${row.gold} vàng, ${row.silver} bạc, ${row.bronze} đồng`;
}

/** Ô hạng: hạng 1-3 hiện huy chương, còn lại hiện số. */
function RankCell({ rank }: { readonly rank: string }) {
  const metal = medalForRank(Number(rank));
  return (
    <View style={styles.rankCol}>
      {metal ? (
        <AppMedal metal={metal} size={22} />
      ) : (
        <Text style={styles.rankText}>{rank}</Text>
      )}
    </View>
  );
}

/** Tổng kết giải đấu vừa kết thúc (bảng huy chương toàn đoàn) kèm link xem kết quả. */
export function HomeRecentRecapCard({
  recap,
  onPressResults,
}: IHomeRecentRecapCardProps) {
  return (
    <View style={styles.root}>
      <AppPressable
        accessibilityLabel={[
          recap.name,
          ...recap.standings.map(standingLabel),
          'Xem kết quả',
        ].join('. ')}
        accessibilityRole="button"
        onPress={() => onPressResults?.(recap)}
        style={({ pressed }) => [
          styles.card,
          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        ]}
      >
        <View style={styles.ribbon}>
          <AppRibbonBar />
        </View>
        <View style={styles.header}>
          <Text style={styles.overline}>{recap.overline}</Text>
          <Text numberOfLines={2} style={styles.title}>
            {recap.name}
          </Text>
        </View>

        {/* Bảng huy chương: cột V = vàng, B = bạc, Đ = đồng */}
        <View style={styles.tableHeader}>
          <View style={styles.rankCol} />
          <Text style={styles.teamColHeader}>TOÀN ĐOÀN</Text>
          <Text style={styles.medalColHeader}>V</Text>
          <Text style={styles.medalColHeader}>B</Text>
          <Text style={styles.medalColHeader}>Đ</Text>
        </View>

        <View style={styles.rowsContainer}>
          {recap.standings.map(row => (
            <View key={row.rank} style={styles.tableRow}>
              <RankCell rank={row.rank} />
              <Text numberOfLines={1} style={styles.teamText}>
                {row.team}
              </Text>
              <Text style={styles.medalText}>{row.gold}</Text>
              <Text style={styles.medalText}>{row.silver}</Text>
              <Text style={styles.medalText}>{row.bronze}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Text style={styles.actionText}>XEM KẾT QUẢ</Text>
          <AppIcon
            color={semanticColors.text.accent}
            name="arrowRight"
            size={12}
          />
        </View>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 18,
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    overflow: 'hidden',
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  ribbon: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  header: {
    gap: 4,
  },
  overline: {
    color: semanticColors.text.highlight,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 16,
    lineHeight: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 4,
  },
  rankCol: {
    width: 26,
  },
  teamColHeader: {
    flex: 1,
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 1,
  },
  medalColHeader: {
    width: 32,
    textAlign: 'center',
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  rowsContainer: {
    gap: 8,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: semanticColors.stitch.color,
    borderStyle: 'dashed',
  },
  rankText: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 14,
  },
  teamText: {
    flex: 1,
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.body.semiBold,
    fontSize: 14,
  },
  medalText: {
    width: 32,
    textAlign: 'center',
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  actionText: {
    color: semanticColors.text.accent,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 11,
    letterSpacing: 1,
  },
});
