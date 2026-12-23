import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppAvatar, AppBeltBar, AppHeroGlow, AppRibbonBar } from '@jujistu/ui';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { IAthleteProfile, IAthleteSummary } from '../types/athlete.types';

// Chiều cao cố định của banner hồ sơ, màn hình dùng để căn các phần bên dưới
export const ATHLETE_HERO_HEIGHT = 372;

export interface IAthleteProfileHeroProps {
  readonly athlete: IAthleteSummary;
  readonly profile: IAthleteProfile;
}

/**
 * Banner đầu hồ sơ VĐV (ảnh, tên, thông tin phụ, đai), cao `ATHLETE_HERO_HEIGHT`.
 * Không có ảnh thì hiện nền băng xanh với dải lụa và chữ cái đầu của tên.
 */
export function AthleteProfileHero({
  athlete,
  profile,
}: IAthleteProfileHeroProps) {
  return (
    <View style={styles.root} testID="athlete-hero">
      {profile.photo ? (
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          source={profile.photo}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <>
          <AppHeroGlow ribbons="sweep" />
          <View style={styles.initials}>
            <AppAvatar name={athlete.name} size={120} />
          </View>
        </>
      )}
      {/* Lớp phủ gradient mờ dần xuống nền để chữ ở cuối banner dễ đọc trên ảnh */}
      <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="athlete-hero-scrim" x1="0" x2="0" y1="0" y2="1">
            <Stop
              offset="0.3"
              stopColor={semanticColors.background.canvas}
              stopOpacity="0"
            />
            <Stop
              offset="0.7"
              stopColor={semanticColors.background.canvas}
              stopOpacity="0.72"
            />
            <Stop
              offset="1"
              stopColor={semanticColors.background.canvas}
              stopOpacity="1"
            />
          </LinearGradient>
        </Defs>
        <Rect fill="url(#athlete-hero-scrim)" height="100%" width="100%" />
      </Svg>
      <View style={styles.info}>
        <Text style={styles.overline}>{profile.overline}</Text>
        <Text accessibilityRole="header" style={styles.name}>
          {athlete.name}
        </Text>
        <Text style={styles.subtitle}>{profile.subtitle}</Text>
        {profile.belt ? (
          <View style={styles.beltRow}>
            <AppBeltBar
              belt={profile.belt}
              degrees={profile.beltDegrees ?? 0}
              height={14}
              width={150}
            />
            <Text style={styles.beltLabel}>{profile.beltLabel}</Text>
          </View>
        ) : null}
      </View>
      <AppRibbonBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: semanticColors.background.eventSurface,
    height: ATHLETE_HERO_HEIGHT,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  initials: { position: 'absolute', right: 24, top: 96 },
  info: { gap: 8, paddingBottom: 18, paddingHorizontal: 20 },
  overline: { ...dsTypography.overline, color: semanticColors.text.highlight },
  name: { ...dsTypography.display, color: semanticColors.text.primary },
  subtitle: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
  },
  beltRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  beltLabel: { ...dsTypography.overline, color: semanticColors.text.tertiary },
});
