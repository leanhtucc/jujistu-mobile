import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppAvatar, AppBeltBar, AppCard, AppIcon } from '@jujistu/ui';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { IAthleteSummary } from '../types/athlete.types';

export interface IAthleteSpotlightCardProps {
  readonly athlete: IAthleteSummary;
  readonly teaser: string;
  readonly onPress?: (athlete: IAthleteSummary) => void;
}

/** Thẻ lớn giới thiệu VĐV nổi bật kèm câu teaser ngắn; bấm vào để xem hành trình. */
export function AthleteSpotlightCard({
  athlete,
  teaser,
  onPress,
}: IAthleteSpotlightCardProps) {
  return (
    <Pressable
      accessibilityLabel={`VĐV nổi bật tuần: ${athlete.name}. ${teaser}. Xem hành trình`}
      accessibilityRole="button"
      onPress={() => onPress?.(athlete)}
      testID="athlete-spotlight"
    >
      <AppCard stitched style={styles.card} variant="elevated">
        <View style={styles.row}>
          {athlete.avatarUrl ? (
            <Image
              accessibilityIgnoresInvertColors
              source={{ uri: athlete.avatarUrl }}
              style={styles.photo}
            />
          ) : (
            <View style={styles.avatar}>
              <AppAvatar belt={athlete.belt} name={athlete.name} size={88} />
            </View>
          )}
          <View style={styles.body}>
            <Text style={styles.overline}>VĐV NỔI BẬT TUẦN</Text>
            <Text style={styles.name}>{athlete.name}</Text>
            <Text style={styles.teaser}>{teaser}</Text>
            {athlete.belt ? (
              <AppBeltBar belt={athlete.belt} degrees={0} height={12} />
            ) : null}
            <View style={styles.cta}>
              <Text style={styles.ctaText}>XEM HÀNH TRÌNH</Text>
              <AppIcon
                accessible={false}
                color={semanticColors.text.accent}
                name="arrowRight"
                size={12}
              />
            </View>
          </View>
        </View>
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 160 },
  // Chiều cao cố định để kích thước gốc của ảnh không làm giãn thẻ
  row: { flexDirection: 'row', height: 168 },
  // Khi không có ảnh, avatar chữ cái cần padding bên trong thẻ, nếu không sẽ dính vào góc
  avatar: { paddingLeft: 16, paddingTop: 16 },
  photo: {
    backgroundColor: semanticColors.background.eventSurface,
    borderRightColor: semanticColors.border.subtle,
    borderRightWidth: 1,
    height: '100%',
    width: 118,
  },
  body: {
    flex: 1,
    gap: 8,
    paddingBottom: 16,
    paddingLeft: 16,
    paddingRight: 22,
    paddingTop: 16,
  },
  overline: { ...dsTypography.overline, color: semanticColors.text.highlight },
  name: { ...dsTypography.title, color: semanticColors.text.primary },
  teaser: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
  },
  cta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    marginTop: 'auto',
  },
  ctaText: { ...dsTypography.overline, color: semanticColors.text.accent },
});
