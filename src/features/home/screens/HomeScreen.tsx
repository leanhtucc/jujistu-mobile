// Màn Home: ghép các section (header, hero, lối tắt, giải đấu, vé, video, VĐV, shop, tin tức).
// Luồng: MainNavigator -> HomeScreen (file này) -> các section trong `../components`.
// Không giữ remote state và không tự điều hướng: mọi lần chạm báo lên qua `onPress*`.
import {
  selectResponsiveValue,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { primitiveColors } from '@jujistu/shared/theme';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
  IHomeAthleteSpotlight,
  IHomeHeroSlide,
  THomeMode,
  IHomeNewsItem,
  IHomeProductHighlight,
  IHomeShortcut,
  IHomeUpcomingTournament,
  IHomeVideoItem,
  ITicketSession,
} from '../data/home-content';
import { GuestAccountHeader } from '../components/GuestAccountHeader';
import { HomeAthleteSpotlightCard } from '../components/HomeAthleteSpotlightCard';
import { HomeEmberGlowBackground } from '../components/HomeEmberGlowBackground';

const phoneBackgroundImage = require('../../../../assets/image/backgrounds/bg_home.png');
const tabletBackgroundImage = require('../../../../assets/image/backgrounds/bg_home_tablet.png');
import { HomeEventTicketSection } from '../components/HomeEventTicketSection';
import { HomeFeaturedVideoSection } from '../components/HomeFeaturedVideoSection';
import { HomeHeader } from '../components/HomeHeader';
import { HomeHeroCarousel } from '../components/HomeHeroCarousel';
import { HomeNewsSection } from '../components/HomeNewsSection';
import { HomeProductsSection } from '../components/HomeProductsSection';
import { HomeQuickActions } from '../components/HomeQuickActions';
import { HomeRecentRecapCard } from '../components/HomeRecentRecapCard';
import { HomeUpcomingTournamentCard } from '../components/HomeUpcomingTournamentCard';

export interface IHomeScreenProps {
  readonly coinBalance?: number;
  readonly hasUnreadNotifications?: boolean;
  readonly mode?: THomeMode;
  readonly onLogin?: () => void;
  readonly onLogout?: () => void;
  readonly onPressAllNews?: () => void;
  readonly onPressAllVideos?: () => void;
  readonly onPressAthlete?: (name: string) => void;
  readonly onPressAthleteJourney?: (athlete: IHomeAthleteSpotlight) => void;
  readonly onPressChooseSeat?: (session: ITicketSession) => void;
  readonly onPressCoins?: () => void;
  readonly onPressHeroSlide?: (slide: IHomeHeroSlide) => void;
  readonly onPressLive?: () => void;
  readonly onPressNews?: (item: IHomeNewsItem) => void;
  readonly onPressNotifications?: () => void;
  readonly onPressProduct?: (product: IHomeProductHighlight) => void;
  readonly onPressResults?: () => void;
  readonly onPressSchedule?: () => void;
  readonly onPressShop?: () => void;
  readonly onPressShortcut?: (shortcut: IHomeShortcut) => void;
  readonly onPressTickets?: () => void;
  readonly onPressTournament?: (tournament: IHomeUpcomingTournament) => void;
  readonly onPressVideo?: (item: IHomeVideoItem) => void;
  readonly onReady?: () => void;
  readonly onToggleRemind?: (reminded: boolean) => void;
  readonly user?: {
    readonly avatarUrl?: string | null;
    readonly displayName: string;
  } | null;
}

/**
 * Màn Home (ADR-0011/0017): ghép các section và báo mọi lần chạm lên qua `onPress*`.
 * Gọi `onReady` khi nền, ảnh hero đầu và layout đã sẵn sàng để splash khởi động ẩn đi (ADR-0009).
 */
export function HomeScreen({
  coinBalance = 12500,
  hasUnreadNotifications,
  mode: _mode,
  onLogin,
  onLogout,
  onPressAllNews,
  onPressAllVideos,
  onPressAthlete,
  onPressAthleteJourney,
  onPressChooseSeat,
  onPressCoins,
  onPressHeroSlide,
  onPressLive: _onPressLive,
  onPressNews,
  onPressNotifications,
  onPressProduct,
  onPressResults,
  onPressSchedule,
  onPressShop,
  onPressShortcut,
  onPressTickets,
  onPressTournament,
  onPressVideo,
  onReady,
  onToggleRemind,
  user,
}: IHomeScreenProps) {
  const insets = useSafeAreaInsets();
  const responsive = useResponsive();
  // `user === null` nghĩa là khách chưa đăng nhập; `undefined` vẫn coi là đã đăng nhập
  const isGuest = user === null;
  // Tablet hoặc landscape dùng ảnh nền riêng, hiển thị dạng contain
  const backgroundImage =
    responsive.isTablet || responsive.isLandscape
      ? tabletBackgroundImage
      : phoneBackgroundImage;
  const backgroundResizeMode =
    responsive.isTablet || responsive.isLandscape ? 'contain' : 'cover';
  // Ba điều kiện sẵn sàng: ảnh nền đã load (hoặc lỗi), ảnh hero đầu đã load, màn đã có layout
  const [backgroundSettled, setBackgroundSettled] = useState(false);
  const [criticalContentSettled, setCriticalContentSettled] = useState(false);
  const [hasLayout, setHasLayout] = useState(false);

  // Khoảng cách dọc giữa các section theo nhóm màn hình
  const sectionSpacing = selectResponsiveValue(responsive, {
    compactPhone: {
      quick: 12,
      card: 16,
      section: 20,
    },
    largePhone: {
      quick: 16,
      card: 18,
      section: 24,
    },
    tablet: {
      quick: 20,
      card: 22,
      section: 28,
    },
  });

  // Đủ ba điều kiện thì báo `onReady` cho shell
  useEffect(() => {
    if (backgroundSettled && criticalContentSettled && hasLayout) {
      onReady?.();
    }
  }, [backgroundSettled, criticalContentSettled, hasLayout, onReady]);

  // Chuyển lối tắt thành callback cụ thể (lịch giải, kết quả, vé, video) khi không có handler chung
  const handleShortcutPress = useCallback(
    (shortcut: IHomeShortcut) => {
      // Đã có handler chung thì handler đó lo điều hướng; gọi thêm handler riêng
      // sẽ đẩy cùng một màn hai lần
      if (onPressShortcut) {
        onPressShortcut(shortcut);
        return;
      }
      if (shortcut.key === 'tournaments') onPressSchedule?.();
      else if (shortcut.key === 'results') onPressResults?.();
      else if (shortcut.key === 'tickets') onPressTickets?.();
      else if (shortcut.key === 'videos') onPressAllVideos?.();
    },
    [
      onPressAllVideos,
      onPressResults,
      onPressSchedule,
      onPressShortcut,
      onPressTickets,
    ],
  );

  return (
    <View onLayout={() => setHasLayout(true)} style={styles.root}>
      {/* Nền: ánh lửa trên nền tối */}
      <HomeEmberGlowBackground />
      {/* Ảnh nền ẩn (1x1, opacity 0) chỉ để biết khi nào ảnh nền đã tải xong cho `onReady` */}
      <Image
        accessibilityIgnoresInvertColors
        accessible={false}
        onError={() => setBackgroundSettled(true)}
        onLoad={() => setBackgroundSettled(true)}
        resizeMode={backgroundResizeMode}
        source={backgroundImage}
        style={styles.hiddenBackground}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 12) },
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.screen}
      >
        {/* Khách thấy header đăng nhập, người dùng đã đăng nhập thấy header tài khoản */}
        {isGuest ? (
          <GuestAccountHeader onLogin={onLogin} />
        ) : (
          <HomeHeader
            coinBalance={coinBalance}
            hasUnreadNotifications={hasUnreadNotifications}
            onOpenCoins={onPressCoins}
            onLogout={onLogout}
            onOpenNotifications={onPressNotifications}
            userName={user?.displayName ?? 'Minh'}
          />
        )}

        {/* 1. Lối tắt */}
        <View style={{ marginTop: sectionSpacing.quick }}>
          <HomeQuickActions onPressAction={handleShortcutPress} />
        </View>

        {/* 2. Giải đấu sắp tới (đếm ngược) */}
        <View style={{ marginTop: sectionSpacing.card }}>
          <HomeUpcomingTournamentCard
            onPressTournament={onPressTournament ?? onPressSchedule}
            onToggleRemind={onToggleRemind}
          />
        </View>

        {/* 3. Tổng kết giải vừa kết thúc */}
        <View style={{ marginTop: sectionSpacing.card }}>
          <HomeRecentRecapCard onPressResults={onPressResults} />
        </View>

        {/* 4. Carousel hero; ảnh đầu tải xong là điều kiện sẵn sàng của màn */}
        <View style={{ marginTop: sectionSpacing.card }}>
          <HomeHeroCarousel
            onInitialImageSettled={() => setCriticalContentSettled(true)}
            onPressSlide={onPressHeroSlide}
          />
        </View>

        {/* 5. Vé vào sân; không có handler chọn chỗ riêng thì mở màn vé */}
        <View style={{ marginTop: sectionSpacing.section }}>
          <HomeEventTicketSection
            onPressChooseSeat={
              onPressChooseSeat ?? (_sess => onPressTickets?.())
            }
            onPressEvent={_ev => onPressTickets?.()}
          />
        </View>

        {/* 6. Video phát lại và highlight */}
        <View style={{ marginTop: sectionSpacing.section }}>
          <HomeFeaturedVideoSection
            onPressAll={onPressAllVideos}
            onPressItem={onPressVideo}
          />
        </View>

        {/* 7. VĐV nổi bật; báo cả hành trình lẫn tên VĐV */}
        <View style={{ marginTop: sectionSpacing.section }}>
          <HomeAthleteSpotlightCard
            onPressJourney={ath => {
              onPressAthleteJourney?.(ath);
              onPressAthlete?.(ath.name);
            }}
          />
        </View>

        {/* 8. Sản phẩm từ shop */}
        <View style={{ marginTop: sectionSpacing.section }}>
          <HomeProductsSection
            onOpenShop={onPressShop}
            onSelectProduct={onPressProduct}
          />
        </View>

        {/* 9. Tin tức */}
        <View style={{ marginTop: sectionSpacing.section }}>
          <HomeNewsSection
            onPressAll={onPressAllNews}
            onPressItem={onPressNews}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: primitiveColors.neutral[900],
  },
  topInset: {
    backgroundColor: 'transparent',
  },
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: 48,
  },
  hiddenBackground: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
});
