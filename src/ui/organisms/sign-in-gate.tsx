import {
  dsTypography,
  radius,
  semanticColors,
  spacing,
} from '@jujistu/shared/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../atoms/app-button';
import { AppEmberGlow } from '../atoms/app-ember-glow';
import { AppIcon, type IconName } from '../atoms/icon';
import { AppCard } from '../molecules/app-card';

import { AppHeader } from './app-header';

/** Which screen the prompt stands in for; picks its title, icon and copy. */
export type SignInGateKind =
  | 'athletes'
  | 'mission'
  | 'orders'
  | 'shop'
  | 'tickets'
  | 'tournament';

const COPY: Record<
  SignInGateKind,
  { description: string; icon: IconName; label: string }
> = {
  athletes: {
    description:
      'Hồ sơ, thành tích và hành trình thi đấu của từng vận động viên.',
    icon: 'athletesActive',
    label: 'Vận động viên',
  },
  mission: {
    description: 'Điểm danh mỗi ngày, xem video, mở hồ sơ VĐV để nhận Xu.',
    icon: 'target',
    label: 'Nhiệm vụ',
  },
  orders: {
    description: 'Mua sản phẩm, thanh toán và theo dõi đơn hàng của bạn.',
    icon: 'shoppingBag',
    label: 'Đơn hàng',
  },
  shop: {
    description:
      'Sản phẩm chính hãng của giải, mua và theo dõi đơn ngay trong app.',
    icon: 'storefront',
    label: 'Shop',
  },
  tickets: {
    description: 'Mua vé vào xem giải và giữ vé của bạn ở một nơi.',
    icon: 'ticket',
    label: 'Vé',
  },
  tournament: {
    description: 'Lịch thi đấu, bảng đấu, kết quả và vé của từng giải.',
    icon: 'trophy',
    label: 'Giải đấu',
  },
};

export interface SignInPromptProps {
  readonly kind: SignInGateKind;
  readonly onBack?: () => void;
  /** Without it the card shows no button. */
  readonly onLogin?: () => void;
}

/** Sign-in card shown in place of a screen that needs an account. */
export function SignInPrompt({ kind, onBack, onLogin }: SignInPromptProps) {
  const insets = useSafeAreaInsets();
  const { description, icon, label } = COPY[kind];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppEmberGlow intensity={0.5} />
      {onBack ? (
        <AppHeader
          backAccessibilityLabel="Quay lại"
          onBackPress={onBack}
          title={label}
        />
      ) : null}
      <View style={styles.body} testID="sign-in-gate">
        <AppCard
          cutColor={semanticColors.background.canvas}
          stitched
          style={styles.card}
          variant="elevated"
        >
          <View style={styles.content}>
            <View style={styles.medallion}>
              <AppIcon
                accessible={false}
                color={semanticColors.text.accent}
                name={icon}
                size={28}
              />
            </View>
            <Text accessibilityRole="header" style={styles.title}>
              {label}
            </Text>
            <Text style={styles.text}>{description}</Text>
            {onLogin ? (
              <View style={styles.button}>
                <AppButton label="Đăng nhập" onPress={onLogin} size="lg" />
              </View>
            ) : null}
          </View>
        </AppCard>
      </View>
    </View>
  );
}

export interface SignInGateProps extends SignInPromptProps {
  readonly children: React.ReactNode;
  readonly signedIn: boolean;
}

/**
 * Shows the screen only for a signed-in user. Otherwise it renders the sign-in
 * card instead, so the screen's hooks never run and no data is fetched.
 */
export function SignInGate({ children, signedIn, ...prompt }: SignInGateProps) {
  return signedIn ? <>{children}</> : <SignInPrompt {...prompt} />;
}

const MEDALLION = 64;

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 72,
    paddingHorizontal: spacing.gutter,
  },
  card: { alignSelf: 'center', maxWidth: 420, width: '100%' },
  content: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  medallion: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.accentTint,
    borderColor: semanticColors.border.accent,
    borderRadius: radius.lg,
    borderWidth: 1,
    height: MEDALLION,
    justifyContent: 'center',
    marginBottom: 12,
    width: MEDALLION,
  },
  title: {
    ...dsTypography.title,
    color: semanticColors.text.primary,
    textAlign: 'center',
  },
  text: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  button: { alignSelf: 'stretch', marginTop: 16 },
});
