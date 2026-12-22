// Màn Home: ghép các section (header, hero, lối tắt, giải đấu, vé, video, VĐV, shop, tin tức).
// Luồng: MainNavigator -> HomeScreen (file này) -> các section trong `../components`.
// Dữ liệu lấy qua `useHome`; không tự điều hướng: mọi lần chạm báo lên qua `onPress*`.
import {
  selectResponsiveValue,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { primitiveColors } from '@jujistu/shared/theme';
import { AppButton } from '@jujistu/ui';
import { formatDate } from '@jujistu/shared/utils/format-date';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
  IHomeAthleteSpotlight,
  IHomeHeroSlide,
  THomeMode,
  IHomeNewsItem,
  IHomeProductHighlight,
  IHomeRecentRecap,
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
import { useHome } from '../hooks/use-home';

const WEEKDAYS = [
  'CHỦ NHẬT',
  'THỨ HAI',
  'THỨ BA',
  'THỨ TƯ',
  'THỨ NĂM',
  'THỨ SÁU',
  'THỨ BẢY',
];

/** Dòng ngày ở header, ví dụ `THỨ TƯ · 07/10`. */
function todayLabel(): string {
  const now = new Date();
  return `${WEEKDAYS[now.getDay()]} · ${formatDate(now.toISOString()).slice(
    0,
    5,
  )}`;
}

export interface IHomeScreenProps {
  readonly coinBalance?: number;
  readonly hasUnreadNotifications?: boolean;
  readonly mode?: THomeMode;
  readonly onLogin?: () => void;
  readonly onLogout?: () => void;
  readonly onPressAllNews?: () => void;
  readonly onPressAllVideos?: () => void;
  readonly onPressAthlete?: (athlete: IHomeAthleteSpotlight) => void;
  readonly onPressChooseSeat?: (session: ITicketSession) => void;
  readonly onPressCoins?: () => void;
  readonly onPressHeroSlide?: (slide: IHomeHeroSlide) => void;
  readonly onPressNews?: (item: IHomeNewsItem) => void;
  readonly onPressNotifications?: () => void;
  readonly onPressProduct?: (product: IHomeProductHighlight) => void;
  readonly onPressResults?: (recap: IHomeRecentRecap) => void;
  readonly onPressSchedule?: () => void;
  readonly onPressShop?: () => void;
  readonly onPressTickets?: () => void;
  readonly onPressTournament?: (tournament: IHomeUpcomingTournament) => void;
  readonly onPressVideo?: (item: IHomeVideoItem) => void;
  readonly onReady?: () => void;
  /** Buổi đang bán vé do shell truyền vào; rỗng thì ẩn khối vé. */
  readonly ticketSessions?: ReadonlyArray<ITicketSession>;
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
  onPressChooseSeat,
  onPressCoins,
  onPressHeroSlide,
  onPressNews,
  onPressNotifications,
  onPressProduct,
  onPressResults,
  onPressSchedule,
  onPressShop,
  onPressTickets,
  onPressTournament,
  onPressVideo,
  onReady,
  ticketSessions = [],
  user,
}: IHomeScreenProps) {
  const insets = useSafeAreaInsets();
  const responsive = useResponsive();
  const home = useHome();
  const { feed } = home;
  const recap = feed?.recap;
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

  // Chuyển lối tắt thành callback cụ thể; chưa có giải nào kết thúc thì "Kết quả" mở danh sách giải
  const handleShortcutPress = useCallback(
    (shortcut: IHomeShortcut) => {
      if (shortcut.key === 'results' && recap) onPressResults?.(recap);
      else if (shortcut.key === 'tickets') onPressTickets?.();
      else if (shortcut.key === 'videos') onPressAllVideos?.();
      else onPressSchedule?.();
    },
    [onPressAllVideos, onPressResults, onPressSchedule, onPressTickets, recap],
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
            dateText={todayLabel()}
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

        {home.isLoading ? (
          <ActivityIndicator
            accessibilityLabel="Đang tải trang chủ"
            color={primitiveColors.orange[500]}
            style={{ marginTop: sectionSpacing.card }}
          />
        ) : null}
        {home.isError ? (
          <View style={[styles.error, { marginTop: sectionSpacing.card }]}>
            <Text accessibilityRole="alert" style={styles.errorText}>
              Không tải được nội dung trang chủ.
            </Text>
            <AppButton label="Thử lại" onPress={home.retry} size="md" />
          </View>
        ) : null}

        {/* 2. Giải đấu sắp tới (đếm ngược) */}
        {feed?.upcoming ? (
          <View style={{ marginTop: sectionSpacing.card }}>
            <HomeUpcomingTournamentCard
              onPressTournament={onPressTournament}
              tournament={feed.upcoming}
            />
          </View>
        ) : null}

        {/* 3. Tổng kết giải vừa kết thúc */}
        {recap ? (
          <View style={{ marginTop: sectionSpacing.card }}>
            <HomeRecentRecapCard
              onPressResults={onPressResults}
              recap={recap}
            />
          </View>
        ) : null}

        {/* 4. Carousel hero; đổi key khi banner từ server thay slide dự phòng để về lại slide đầu */}
        <View style={{ marginTop: sectionSpacing.card }}>
          <HomeHeroCarousel
            key={home.slides[0].id}
            onInitialImageSettled={() => setCriticalContentSettled(true)}
            onPressSlide={onPressHeroSlide}
            slides={home.slides}
          />
        </View>

        {/* 5. Vé vào sân */}
        {ticketSessions.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeEventTicketSection
              onPressChooseSeat={onPressChooseSeat}
              sessions={ticketSessions}
            />
          </View>
        ) : null}

        {/* 6. Video phát lại và highlight */}
        {feed?.videos.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeFeaturedVideoSection
              items={feed.videos}
              onPressAll={onPressAllVideos}
              onPressItem={onPressVideo}
            />
          </View>
        ) : null}

        {/* 7. VĐV nổi bật */}
        {feed?.spotlight ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeAthleteSpotlightCard
              onPressJourney={onPressAthlete}
              spotlight={feed.spotlight}
            />
          </View>
        ) : null}

        {/* 8. Sản phẩm từ shop */}
        {home.products.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeProductsSection
              onOpenShop={onPressShop}
              onSelectProduct={onPressProduct}
              products={home.products}
            />
          </View>
        ) : null}

        {/* 9. Tin tức */}
        {feed?.news.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeNewsSection
              news={feed.news}
              onPressAll={onPressAllNews}
              onPressItem={onPressNews}
            />
          </View>
        ) : null}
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
  error: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  errorText: {
    color: primitiveColors.neutral[300],
    fontSize: 14,
  },
  hiddenBackground: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
});
