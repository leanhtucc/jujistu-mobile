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
import { AppIcon, type TIconName } from '../atoms/icon';
import { AppCard } from '../molecules/app-card';

import { AppHeader } from './app-header';

/** Màn hình mà prompt đang thay thế; quyết định tiêu đề, icon và nội dung. */
export type TSignInGateKind =
  | 'athletes'
  | 'mission'
  | 'orders'
  | 'shop'
  | 'tickets'
  | 'tournament';

// Nội dung hiển thị (nhãn, mô tả, icon) cho từng loại màn hình cần đăng nhập
const COPY: Record<
  TSignInGateKind,
  { description: string; icon: TIconName; label: string }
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

export interface ISignInPromptProps {
  readonly kind: TSignInGateKind;
  readonly onBack?: () => void;
  /** Không truyền thì card không hiển thị nút đăng nhập. */
  readonly onLogin?: () => void;
}

/** Card yêu cầu đăng nhập, hiển thị thay cho màn hình cần tài khoản; có nút quay lại và đăng nhập tuỳ chọn. */
export function SignInPrompt({ kind, onBack, onLogin }: ISignInPromptProps) {
  // Chừa safe area phía trên và lấy nội dung theo loại màn hình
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

export interface ISignInGateProps extends ISignInPromptProps {
  readonly children: React.ReactNode;
  readonly signedIn: boolean;
}

/**
 * Chỉ hiển thị màn hình cho người dùng đã đăng nhập. Nếu chưa, render card
 * đăng nhập thay thế để các hook của màn hình không chạy và không tải dữ liệu.
 */
export function SignInGate({
  children,
  signedIn,
  ...prompt
}: ISignInGateProps) {
  return signedIn ? <>{children}</> : <SignInPrompt {...prompt} />;
}

// Đường kính khung tròn chứa icon trên card (px)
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
