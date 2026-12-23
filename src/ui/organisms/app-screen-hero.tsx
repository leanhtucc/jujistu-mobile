import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeroGlow } from '../atoms/app-hero-glow';
import { AppRibbonBar } from '../atoms/app-ribbon-bar';

const CONTENT_MAX_WIDTH = 720;

export interface ITopInsetProps {
  /** Màu nối liền với phần ngay bên dưới; mặc định là màu băng đầu trang. */
  readonly color?: string;
}

/** Dải màu đặc sau thanh trạng thái, đặt ngoài vùng cuộn để nội dung không trôi xuống dưới đồng hồ. */
export function AppTopInset({
  color = semanticColors.background.hero,
}: ITopInsetProps) {
  const { top } = useSafeAreaInsets();
  return <View style={{ backgroundColor: color, height: top }} />;
}

export interface IScreenHeroProps {
  readonly overline: string;
  readonly title: string;
  /** Nút hoặc chip ở bên phải tiêu đề. */
  readonly children?: React.ReactNode;
}

/** Băng đầu trang của các tab: dòng chữ nhỏ, tiêu đề, phần phụ bên phải và dải 6 màu ở đáy. */
export function AppScreenHero({ overline, title, children }: IScreenHeroProps) {
  return (
    <View style={styles.root} testID="app-screen-hero">
      <AppHeroGlow ribbons="corner" />
      <View style={styles.content}>
        <View style={styles.titleBlock}>
          <Text style={styles.overline}>{overline}</Text>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        </View>
        {children}
      </View>
      <AppRibbonBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', width: '100%' },
  content: {
    alignItems: 'flex-end',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 8,
    maxWidth: CONTENT_MAX_WIDTH,
    paddingBottom: 16,
    paddingHorizontal: spacing.gutter,
    paddingTop: 10,
    width: '100%',
  },
  titleBlock: { flex: 1, minWidth: 0 },
  overline: {
    ...dsTypography.overline,
    color: semanticColors.text.highlight,
    marginBottom: 6,
  },
  title: { ...dsTypography.display, color: semanticColors.text.primary },
});
