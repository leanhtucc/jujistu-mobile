import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppIcon, AppPressable } from '@jujistu/ui';
import React, { useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

const emblem = require('../../../../assets/image/brand/emblem.png');

// Máy hẹp hơn mức này (dp) thì ẩn biểu trưng để nhường chỗ cho tên người dùng
const MIN_WIDTH_WITH_EMBLEM = 400;

export interface IHomeHeaderProps {
  readonly dateText?: string;
  readonly userName?: string;
  readonly coinBalance?: number;
  /** Hiện chấm chưa đọc trên chuông. Mặc định true. */
  readonly hasUnreadNotifications?: boolean;
  readonly onLogout?: () => void;
  readonly onOpenCoins?: () => void;
  readonly onOpenNotifications?: () => void;
  readonly onOpenProfile?: () => void;
}

/** Header khi đã đăng nhập: biểu trưng Đại hội, ngày, tên người dùng, số xu, chuông thông báo (chấm chưa đọc) và nút đăng xuất nếu có `onLogout`. */
export function HomeHeader({
  dateText = 'THỨ TƯ · 07/10',
  userName = 'Minh',
  coinBalance = 12500,
  hasUnreadNotifications = true,
  onLogout,
  onOpenCoins,
  onOpenNotifications,
  onOpenProfile,
}: IHomeHeaderProps) {
  const { width } = useWindowDimensions();
  const formattedCoins = coinBalance.toLocaleString('vi-VN');
  const coinScale = useRef(new Animated.Value(1)).current;
  const prevCoins = useRef(coinBalance);

  // Số xu tăng thì chạy hiệu ứng nảy cho pill; luôn ghi nhớ giá trị gần nhất để so sánh lần sau
  React.useEffect(() => {
    if (coinBalance > prevCoins.current) {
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
    prevCoins.current = coinBalance;
  }, [coinBalance, coinScale]);

  // Chạm vào pill xu: nảy pill rồi gọi `onOpenCoins`
  const handleCoinPress = () => {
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
    onOpenCoins?.();
  };

  return (
    <View style={styles.root}>
      {/* Bên trái: biểu trưng, ngày và lời chào */}
      {width >= MIN_WIDTH_WITH_EMBLEM ? (
        <View style={styles.emblemBox}>
          <Image
            accessibilityIgnoresInvertColors
            accessibilityLabel="Biểu trưng Đại hội Thể thao toàn quốc lần thứ X"
            resizeMode="contain"
            source={emblem}
            style={styles.emblem}
          />
        </View>
      ) : null}
      <AppPressable
        accessibilityLabel={`Chào, ${userName}. Mở hồ sơ cá nhân`}
        accessibilityRole="button" // chỉ định là nút để screen reader đọc ra "button" thay vì "text"
        onPress={onOpenProfile} // có người bấm vào tên tôi này
        style={styles.greetingCol}
      >
        <Text numberOfLines={1} style={styles.overline}>
          {dateText}
        </Text>
        <Text numberOfLines={2} style={styles.greetingTitle}>
          Chào, {userName}
        </Text>
      </AppPressable>

      {/* Bên phải: pill số xu, chuông thông báo, đăng xuất */}
      <View style={styles.rightActions}>
        <Animated.View style={{ transform: [{ scale: coinScale }] }}>
          <AppPressable
            accessibilityLabel={`Số dư ${formattedCoins} xu`}
            accessibilityRole="button"
            onPress={handleCoinPress}
            style={({ pressed }) => [
              styles.coinPill,
              pressed && styles.pillPressed,
            ]}
          >
            <AppIcon
              color={semanticColors.text.highlight}
              name="coin"
              size={16}
            />
            <Text style={styles.coinText}>{formattedCoins}</Text>
          </AppPressable>
        </Animated.View>

        <AppPressable
          accessibilityLabel="Thông báo"
          accessibilityRole="button"
          onPress={onOpenNotifications}
          style={({ pressed }) => [
            styles.iconButton,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <AppIcon
            color={semanticColors.text.primary}
            name="bellPhosphor"
            size={18}
          />
          {hasUnreadNotifications ? (
            <View style={styles.unreadBadge} testID="home-unread-badge" />
          ) : null}
        </AppPressable>

        {onLogout ? (
          <AppPressable
            accessibilityLabel="Đăng xuất"
            accessibilityRole="button"
            onPress={onLogout}
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <AppIcon
              color={semanticColors.text.primary}
              name="logOut"
              size={18}
            />
          </AppPressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
  },
  // Nền trắng vì biểu trưng gốc thiết kế cho nền sáng
  emblemBox: {
    alignItems: 'center',
    backgroundColor: semanticColors.text.primary,
    borderRadius: 10,
    height: 42,
    justifyContent: 'center',
    width: 38,
  },
  emblem: {
    height: 34,
    width: 30,
  },
  greetingCol: {
    justifyContent: 'center',
    gap: 2,
    flex: 1,
  },
  overline: {
    color: semanticColors.text.highlight,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  greetingTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.extraBold,
    fontSize: 20,
    letterSpacing: -0.4,
    lineHeight: 23,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 19,
    backgroundColor: semanticColors.background.glass,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
  },
  pillPressed: {
    backgroundColor: semanticColors.background.surfaceSubtle,
  },
  coinText: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: semanticColors.background.glass,
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: semanticColors.status.live,
    borderWidth: 1.5,
    borderColor: semanticColors.background.canvasDeep,
  },
  iconButtonPressed: {
    backgroundColor: semanticColors.background.surfaceSubtle,
  },
});
