/**
 * Màn hình Nhiệm vụ (điểm vào của route).
 * Luồng: MissionScreen -> useMissions (tiến độ, chuỗi đăng nhập, phần thưởng) ->
 * MissionRow / MissionStreakCard để hiển thị.
 * Chỉ lo layout, animation số Xu và toast; state nhiệm vụ và luật thưởng nằm ở hook,
 * số dư lấy từ ví trên server.
 */
import {
  dsTypography,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';
import {
  AppButton,
  AppHeader,
  AppIcon,
  AppProgressBar,
  AppSegmentedControl,
  AppToast,
  SignInPrompt,
} from '@jujistu/ui';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MissionRow } from '../components/MissionRow';
import { MissionStreakCard } from '../components/MissionStreakCard';
import { useMissions } from '../hooks/use-missions';
import type { TMissionAction, TMissionTab } from '../types/mission.types';

const CONTENT_MAX_WIDTH = 720;

export interface IMissionScreenProps {
  readonly onBack?: () => void;
  /** Nhiệm vụ gắn với tài khoản nên người dùng chưa đăng nhập sẽ thấy lời mời đăng nhập. */
  readonly signedIn?: boolean;
  readonly onLogin?: () => void;
  /** Mở màn hình nơi thực hiện hành động của nhiệm vụ (video, vận động viên, cửa hàng). */
  readonly onOpenAction?: (action: TMissionAction) => void;
}

/** Tab Nhiệm vụ: ví Xu, chuỗi đăng nhập, tiến độ tuần và danh sách nhiệm vụ ngày / tuần. */
export function MissionScreen({
  onBack,
  signedIn = true,
  onLogin,
  onOpenAction,
}: IMissionScreenProps) {
  const insets = useSafeAreaInsets();
  const missions = useMissions({ signedIn, onOpenAction });

  // Số Xu tăng thì chip Xu phóng to rồi nảy về kích thước cũ
  const coinScale = useRef(new Animated.Value(1)).current;
  const prevCoins = useRef(missions.coins);

  useEffect(() => {
    if (missions.coins > prevCoins.current) {
      Animated.sequence([
        Animated.timing(coinScale, {
          duration: 90,
          toValue: 1.25,
          useNativeDriver: true,
        }),
        Animated.spring(coinScale, {
          bounciness: 14,
          toValue: 1,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevCoins.current = missions.coins;
  }, [missions.coins, coinScale]);

  // Chưa đăng nhập thì chỉ hiện lời mời đăng nhập
  if (!signedIn) {
    return <SignInPrompt kind="mission" onBack={onBack} onLogin={onLogin} />;
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {onBack ? (
        <AppHeader
          backAccessibilityLabel="Quay lại"
          onBackPress={onBack}
          title="Nhiệm vụ"
        />
      ) : null}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="mission-scroll"
      >
        <View style={styles.column}>
          <View style={[styles.gutter, styles.titleRow]}>
            <View style={styles.titleBlock}>
              <Text style={styles.overline}>NHIỆM VỤ</Text>
              <Text accessibilityRole="header" style={styles.title}>
                Tích Xu mỗi ngày
              </Text>
            </View>
            <Animated.View style={{ transform: [{ scale: coinScale }] }}>
              <View
                accessibilityLabel={`Số dư ${missions.coinsLabel} Xu`}
                accessible
                style={styles.coinChip}
                testID="mission-coins"
              >
                <AppIcon
                  accessible={false}
                  color={semanticColors.text.accent}
                  name="coinsPhosphor"
                  size={16}
                />
                <Text style={styles.coinText}>{missions.coinsLabel}</Text>
              </View>
            </Animated.View>
          </View>

          <View style={styles.gutter}>
            <MissionStreakCard
              days={missions.streak}
              justClaimed={missions.streakClaimed}
              label={missions.streakLabel}
              onClaim={missions.claimStreak}
            />
          </View>

          <View style={[styles.gutter, styles.week]} testID="mission-week">
            <View style={styles.weekHead}>
              <Text style={styles.weekLabel}>Đã hoàn thành tuần này</Text>
              <Text style={styles.weekCount}>
                {missions.weekDone} / {missions.weekTotal}
              </Text>
            </View>
            <AppProgressBar
              accessibilityLabel={`Đã hoàn thành ${missions.weekDone} trên ${missions.weekTotal} nhiệm vụ tuần`}
              height={6}
              segments={missions.weekTotal}
              value={missions.weekFraction}
            />
          </View>

          <View style={styles.gutter}>
            <AppSegmentedControl
              activeKey={missions.activeTab}
              onChange={key => missions.selectTab(key as TMissionTab)}
              options={missions.tabs}
              testID="mission-tabs"
            />
          </View>

          <View style={[styles.gutter, styles.refreshRow]}>
            <AppIcon
              accessible={false}
              color={semanticColors.text.tertiary}
              name="clock"
              size={13}
            />
            <Text style={styles.refresh}>
              Làm mới sau{' '}
              <Text style={styles.refreshTime}>{missions.refreshLabel}</Text>
            </Text>
          </View>

          {missions.isLoading ? (
            <ActivityIndicator
              accessibilityLabel="Đang tải nhiệm vụ"
              color={semanticColors.text.accent}
              testID="mission-loading"
            />
          ) : null}
          {missions.isError ? (
            <View style={[styles.gutter, styles.state]} testID="mission-error">
              <Text style={styles.stateText}>Không tải được nhiệm vụ</Text>
              <AppButton label="Thử lại" onPress={missions.retry} size="md" />
            </View>
          ) : null}

          <View style={[styles.gutter, styles.list]}>
            {missions.missions.map((mission, index) => (
              <MissionRow
                index={index}
                key={mission.id}
                mission={mission}
                onPress={missions.onPressMission}
                shaking={missions.shakingId === mission.id}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {missions.toast ? (
        <View pointerEvents="none" style={styles.toast} testID="mission-toast">
          <AppToast
            message={missions.toast.message}
            status="neutral"
            styleVariant="style2"
            visible
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  content: { alignItems: 'center', paddingBottom: 24, paddingTop: 10 },
  column: { gap: 20, maxWidth: CONTENT_MAX_WIDTH, width: '100%' },
  gutter: { paddingHorizontal: spacing.gutter },
  state: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  stateText: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  titleRow: { alignItems: 'flex-end', flexDirection: 'row', gap: 10 },
  titleBlock: { flex: 1, minWidth: 0 },
  overline: {
    ...dsTypography.overline,
    color: semanticColors.text.accent,
    marginBottom: 6,
  },
  title: { ...dsTypography.display, color: semanticColors.text.primary },
  coinChip: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.accent,
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
  },
  coinText: { ...dsTypography.counter, color: semanticColors.text.primary },
  week: { gap: 8 },
  weekHead: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekLabel: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    fontSize: 12,
    lineHeight: 18,
  },
  weekCount: { ...dsTypography.counter, color: semanticColors.text.primary },
  refreshRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: -8,
  },
  refresh: {
    ...dsTypography.body,
    color: semanticColors.text.tertiary,
    fontSize: 12,
    lineHeight: 16,
  },
  refreshTime: {
    ...dsTypography.counter,
    color: semanticColors.text.secondary,
  },
  list: { gap: 10 },
  toast: {
    bottom: 16,
    left: spacing.gutter,
    position: 'absolute',
    right: spacing.gutter,
  },
});
