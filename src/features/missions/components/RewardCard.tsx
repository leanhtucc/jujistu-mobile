import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { remoteImage } from '@jujistu/shared/utils/remote-image';
import { AppButton } from '@jujistu/ui';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { formatCoins } from '../data/mission-selectors';
import type { IRewardRowModel } from '../types/reward.types';

export interface IRewardCardProps {
  readonly reward: IRewardRowModel;
  /** Đang gửi yêu cầu đổi món này. */
  readonly busy: boolean;
  /** Đang đổi một món khác nên tạm khóa nút. */
  readonly disabled: boolean;
  readonly onRedeem: (reward: IRewardRowModel) => void;
}

/** Lý do chưa đổi được, hiện thay cho nút Đổi. */
function blockedLabel(reward: IRewardRowModel): string {
  switch (reward.status) {
    case 'redeemed':
      return 'Đã đổi';
    case 'expired':
      return 'Hết hạn';
    case 'soldOut':
      return 'Hết quà';
    default:
      return `Thiếu ${formatCoins(reward.missingCoins)} Xu`;
  }
}

/** Một món quà: ảnh, tên, giá Xu, số lượng còn, hạn đổi, và nút Đổi hoặc lý do chưa đổi được. */
export function RewardCard({
  reward,
  busy,
  disabled,
  onRedeem,
}: IRewardCardProps) {
  return (
    <View style={styles.card} testID={`reward-${reward.id}`}>
      <Image
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        source={remoteImage(reward.imageUrl)}
        style={styles.image}
      />
      <View style={styles.body}>
        <Text style={styles.name}>{reward.name}</Text>
        <Text style={styles.price}>{formatCoins(reward.price)} Xu</Text>
        <Text style={styles.meta}>
          {`Còn ${reward.stock} · ${reward.expiryLabel}`}
        </Text>
      </View>
      {reward.status === 'available' ? (
        <AppButton
          accessibilityLabel={`Đổi ${reward.name}`}
          disabled={disabled}
          label="Đổi"
          loading={busy}
          onPress={() => onRedeem(reward)}
          size="md"
        />
      ) : (
        <Text style={styles.blocked}>{blockedLabel(reward)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 12,
  },
  image: {
    backgroundColor: semanticColors.background.surfaceSubtle,
    borderRadius: 12,
    height: 72,
    width: 72,
  },
  body: { flex: 1, gap: 4 },
  name: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  price: { ...dsTypography.counter, color: semanticColors.text.highlight },
  meta: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 16,
  },
  blocked: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 13,
    maxWidth: 96,
    textAlign: 'right',
  },
});
