/**
 * Màn Lịch sử đổi quà: từng lượt đổi kèm mã nhận quà, và cách liên hệ ban tổ chức.
 * Luồng: RedemptionsScreen -> useRedemptions -> reward-service.
 */
import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { formatDate } from '@jujistu/shared/utils/format-date';
import { remoteImage } from '@jujistu/shared/utils/remote-image';
import { AppButton, AppHeader } from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatCoins } from '../data/mission-selectors';
import { REWARD_CONTACTS } from '../data/reward-contact';
import { useRedemptions } from '../hooks/use-rewards';
import type { IRedemption } from '../types/reward.types';

export interface IRedemptionsScreenProps {
  /** Tài khoản đang đăng nhập; lịch sử được lưu tạm riêng cho từng tài khoản. */
  readonly userId: string;
  readonly onBack: () => void;
}

/** Một lượt đổi: ảnh, tên quà, số Xu đã trừ, ngày đổi, mã (chọn và chép được) và trạng thái. */
function RedemptionRow({ redemption }: { readonly redemption: IRedemption }) {
  const delivered = redemption.deliveredAt !== null;
  return (
    <View style={styles.row} testID={`redemption-${redemption.code}`}>
      <Image
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        source={remoteImage(redemption.imageUrl)}
        style={styles.image}
      />
      <View style={styles.body}>
        <Text style={styles.name}>{redemption.rewardName}</Text>
        <Text style={styles.meta}>
          {`−${formatCoins(redemption.price)} Xu · ${formatDate(
            redemption.createdAt,
          )}`}
        </Text>
        <Text selectable style={styles.code}>
          {redemption.code}
        </Text>
        <Text style={delivered ? styles.meta : styles.waiting}>
          {redemption.deliveredAt
            ? `Đã nhận quà ${formatDate(redemption.deliveredAt)}`
            : 'Chờ nhận quà'}
        </Text>
      </View>
    </View>
  );
}

/** Hướng dẫn nhận quà kèm các kênh liên hệ của ban tổ chức. */
function ClaimGuide() {
  return (
    <View style={styles.guide} testID="redemptions-guide">
      <Text accessibilityRole="header" style={styles.name}>
        Cách nhận quà
      </Text>
      <Text style={styles.meta}>
        Gửi mã đổi quà cho ban tổ chức qua một trong các kênh dưới đây. Mỗi mã
        chỉ dùng được một lần.
      </Text>
      {REWARD_CONTACTS.map(contact => (
        <View key={contact.label} style={styles.contact}>
          <Text style={styles.meta}>{contact.label}</Text>
          <Text selectable style={styles.contactValue}>
            {contact.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Lịch sử đổi quà của người dùng, mới nhất trước, kèm cách nhận quà. */
export function RedemptionsScreen({ userId, onBack }: IRedemptionsScreenProps) {
  const insets = useSafeAreaInsets();
  const history = useRedemptions(userId);

  // Nội dung khi danh sách rỗng: đang tải, lỗi (kèm thử lại) hoặc chưa đổi món nào
  let empty: React.ReactNode;
  if (history.isLoading) {
    empty = (
      <ActivityIndicator
        accessibilityLabel="Đang tải lịch sử đổi quà"
        color={semanticColors.text.accent}
        testID="redemptions-loading"
      />
    );
  } else if (history.isLoadingError) {
    empty = (
      <View style={styles.error} testID="redemptions-error">
        <Text style={styles.note}>Không tải được lịch sử đổi quà</Text>
        <AppButton label="Thử lại" onPress={history.refresh} size="md" />
      </View>
    );
  } else {
    empty = (
      <Text style={styles.note} testID="redemptions-empty">
        Bạn chưa đổi món quà nào
      </Text>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Lịch sử đổi quà"
      />
      <FlatList
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
        data={history.redemptions}
        keyExtractor={redemption => redemption.code}
        ListEmptyComponent={<View style={styles.empty}>{empty}</View>}
        ListFooterComponent={
          history.redemptions.length > 0 ? <ClaimGuide /> : undefined
        }
        onRefresh={history.refresh}
        refreshing={history.isRefreshing}
        renderItem={({ item }) => <RedemptionRow redemption={item} />}
        testID="redemptions-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  list: { gap: 12, padding: spacing.gutter },
  row: {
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
  meta: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 13,
    lineHeight: 18,
  },
  code: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 18,
    lineHeight: 24,
  },
  waiting: {
    ...dsTypography.body,
    color: semanticColors.text.highlight,
    fontSize: 13,
    lineHeight: 18,
  },
  guide: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  contact: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  contactValue: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
    flexShrink: 1,
  },
  empty: { alignItems: 'center', paddingVertical: 48 },
  error: { alignItems: 'center', gap: 16 },
  note: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
});
