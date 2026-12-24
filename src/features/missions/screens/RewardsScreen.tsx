/**
 * Màn Đổi quà: số dư Xu, danh sách quà, hỏi lại trước khi trừ Xu.
 * Luồng: RewardsScreen -> useRewards -> RewardCard. Đổi xong thì mở lịch sử để hiện mã nhận quà.
 */
import { useTransientMessage } from '@jujistu/shared/hooks/use-transient-message';
import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppConfirmSheet, AppHeader, AppToast } from '@jujistu/ui';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RewardCard } from '../components/RewardCard';
import { formatCoins } from '../data/mission-selectors';
import { useRewards } from '../hooks/use-rewards';
import type { IRewardRowModel } from '../types/reward.types';

export interface IRewardsScreenProps {
  /** Tài khoản đang đăng nhập; lịch sử được lưu tạm riêng cho từng tài khoản. */
  readonly userId: string;
  readonly onBack: () => void;
  readonly onOpenHistory: () => void;
}

/** Danh sách quà đổi bằng Xu; mỗi món hiện nút Đổi hoặc lý do chưa đổi được. */
export function RewardsScreen({
  userId,
  onBack,
  onOpenHistory,
}: IRewardsScreenProps) {
  const insets = useSafeAreaInsets();
  const toast = useTransientMessage();
  // Món đang chờ xác nhận; giữ lại khi sheet trượt xuống để chữ không biến mất giữa chừng
  const [selected, setSelected] = useState<IRewardRowModel | null>(null);
  const [confirming, setConfirming] = useState(false);
  const rewards = useRewards({
    userId,
    onRedeemed: onOpenHistory,
    onError: toast.show,
  });

  // Nội dung khi danh sách rỗng: đang tải, lỗi (kèm thử lại) hoặc chưa có quà
  let empty: React.ReactNode;
  if (rewards.isLoading) {
    empty = (
      <ActivityIndicator
        accessibilityLabel="Đang tải quà"
        color={semanticColors.text.accent}
        testID="rewards-loading"
      />
    );
  } else if (rewards.isError) {
    empty = (
      <View style={styles.error} testID="rewards-error">
        <Text style={styles.note}>Không tải được danh sách quà</Text>
        <AppButton label="Thử lại" onPress={rewards.refresh} size="md" />
      </View>
    );
  } else {
    empty = (
      <Text style={styles.note} testID="rewards-empty">
        Chưa có quà để đổi
      </Text>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Đổi quà"
      />
      <FlatList
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        // Chưa biết đã đổi món nào thì không hiện nút Đổi
        data={rewards.isLoading || rewards.isError ? [] : rewards.rewards}
        keyExtractor={reward => String(reward.id)}
        ListEmptyComponent={<View style={styles.empty}>{empty}</View>}
        ListFooterComponent={
          <AppButton
            appearance="ghost"
            label="Lịch sử đổi quà"
            onPress={onOpenHistory}
            size="md"
          />
        }
        ListHeaderComponent={
          <View
            accessibilityLabel={`Số dư của bạn ${rewards.coinsLabel} Xu`}
            accessible
            style={styles.balance}
            testID="rewards-balance"
          >
            <Text style={styles.balanceLabel}>Số dư của bạn</Text>
            <Text style={styles.balanceValue}>{rewards.coinsLabel} Xu</Text>
          </View>
        }
        onRefresh={rewards.refresh}
        refreshing={rewards.isRefreshing}
        renderItem={({ item }) => (
          <RewardCard
            busy={rewards.redeemingId === item.id}
            disabled={rewards.redeemingId !== null}
            onRedeem={reward => {
              setSelected(reward);
              setConfirming(true);
            }}
            reward={item}
          />
        )}
        testID="rewards-list"
      />
      <AppConfirmSheet
        confirmLabel="Đổi quà"
        message={
          selected
            ? `Dùng ${formatCoins(selected.price)} Xu, số dư còn ${formatCoins(
                rewards.coins - selected.price,
              )} Xu. Mỗi món chỉ đổi được một lần và không hoàn lại Xu. Sau khi đổi, ứng dụng hiện mã để bạn nhận quà.`
            : ''
        }
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          if (selected) {
            rewards.redeem(selected.id);
          }
        }}
        title={selected ? `Đổi ${selected.name}?` : ''}
        visible={confirming}
      />
      {toast.message ? (
        <View
          pointerEvents="none"
          style={[styles.toast, { bottom: Math.max(insets.bottom, 16) }]}
          testID="rewards-toast"
        >
          <AppToast
            message={toast.message}
            status="neutral"
            styleVariant="style2"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  list: { gap: 12, padding: spacing.gutter },
  balance: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surfaceElevated,
    borderColor: semanticColors.border.strong,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  balanceLabel: { ...dsTypography.body, color: semanticColors.text.secondary },
  balanceValue: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.highlight,
    fontSize: 22,
    lineHeight: 28,
  },
  empty: { alignItems: 'center', paddingVertical: 48 },
  error: { alignItems: 'center', gap: 16 },
  note: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  toast: {
    left: spacing.gutter,
    position: 'absolute',
    right: spacing.gutter,
  },
});
