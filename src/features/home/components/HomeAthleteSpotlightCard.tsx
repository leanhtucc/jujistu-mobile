import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppAvatar, AppIcon, AppPressable } from '@jujistu/ui';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { IHomeAthleteSpotlight } from '../data/home-content';

export interface IHomeAthleteSpotlightCardProps {
  readonly spotlight: IHomeAthleteSpotlight;
  readonly onPressJourney?: (athlete: IHomeAthleteSpotlight) => void;
}

/** Card VĐV nổi bật; `onPressJourney` mở hành trình của VĐV. */
export function HomeAthleteSpotlightCard({
  spotlight,
  onPressJourney,
}: IHomeAthleteSpotlightCardProps) {
  return (
    <View style={styles.root}>
      <AppPressable
        accessibilityLabel={`Hành trình VĐV ${spotlight.name}`}
        accessibilityRole="button"
        onPress={() => onPressJourney?.(spotlight)}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        {/* Cột trái: ảnh VĐV */}
        <View style={styles.photoCol}>
          {spotlight.image ? (
            <Image
              resizeMode="cover"
              source={spotlight.image}
              style={styles.photoImage}
            />
          ) : (
            <AppAvatar name={spotlight.name} size={72} />
          )}
        </View>

        {/* Cột phải: thông tin, link hành động */}
        <View style={styles.infoCol}>
          <View style={styles.titles}>
            <Text style={styles.overline}>{spotlight.overline}</Text>
            <Text numberOfLines={1} style={styles.name}>
              {spotlight.name}
            </Text>
            <Text numberOfLines={1} style={styles.career}>
              {spotlight.career}
            </Text>
          </View>

          {/* Link xem hành trình (cả card là vùng bấm) */}
          <View style={styles.actionRow}>
            <Text style={styles.actionText}>XEM HÀNH TRÌNH</Text>
            <AppIcon
              color={semanticColors.text.accent}
              name="arrowRight"
              size={12}
            />
          </View>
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
    flexDirection: 'row',
    height: 160,
    borderRadius: 18,
    backgroundColor: semanticColors.background.surface,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
    backgroundColor: semanticColors.background.surfaceSubtle,
  },
  photoCol: {
    width: 118,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: semanticColors.border.default,
    backgroundColor: semanticColors.background.canvas,
    overflow: 'hidden',
  },
  photoImage: {
    width: 118,
    height: 160,
  },
  infoCol: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  titles: {
    gap: 4,
  },
  overline: {
    color: semanticColors.text.highlight,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  name: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 17,
    lineHeight: 21,
  },
  career: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.medium,
    fontSize: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 'auto',
  },
  actionText: {
    color: semanticColors.text.accent,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 11,
    letterSpacing: 1,
  },
});
