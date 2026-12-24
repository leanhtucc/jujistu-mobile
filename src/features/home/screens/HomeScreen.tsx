// Màn Home: ghép các section (header, hero, lối tắt, giải đấu, vé, video, VĐV, shop, tin tức).
// Luồng: MainNavigator -> HomeScreen (file này) -> các section trong `../components`.
// Dữ liệu lấy qua `useHome`; không tự điều hướng: mọi lần chạm báo lên qua `onPress*`.
import {
  selectResponsiveValue,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppButton, AppHeroGlow, AppRibbonBar, AppTopInset } from '@jujistu/ui';
import { formatDate } from '@jujistu/shared/utils/format-date';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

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
  readonly onPressProfile?: () => void; // click mở màn hồ sơ người dùng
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
 * Gọi `onReady` khi ảnh hero đầu và layout đã sẵn sàng để splash khởi động ẩn đi (ADR-0009).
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
  onPressProfile,
  ticketSessions = [],
  user,
}: IHomeScreenProps) {
  const responsive = useResponsive();
  const home = useHome();
  const { feed } = home;
  const recap = feed?.recap;
  // `user === null` nghĩa là khách chưa đăng nhập; `undefined` vẫn coi là đã đăng nhập
  const isGuest = user === null;
  // Hai điều kiện sẵn sàng: ảnh hero đầu đã load (hoặc lỗi), màn đã có layout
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

  // Đủ hai điều kiện thì báo `onReady` cho shell
  useEffect(() => {
    if (criticalContentSettled && hasLayout) {
      onReady?.();
    }
  }, [criticalContentSettled, hasLayout, onReady]);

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
      <AppTopInset />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        style={styles.screen}
      >
        {/* Băng đầu trang: khách thấy header đăng nhập, người dùng đã đăng nhập thấy header tài khoản.
            Dữ liệu: user, số xu, chấm đỏ thông báo do MainNavigator truyền xuống.
            Bấm: hồ sơ, tab Nhiệm vụ (xu), trung tâm thông báo, đăng xuất */}
        <View style={styles.band}>
          <AppHeroGlow ribbons="corner" />
          <View style={styles.bandContent}>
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
                onOpenProfile={onPressProfile}
                userName={user?.displayName ?? 'Minh'}
              />
            )}
          </View>
          <AppRibbonBar />
        </View>

        {/* 1. Lối tắt. Dữ liệu: danh sách cố định trong app.
            Bấm: tab Giải đấu, kết quả giải vừa xong, mua vé, thư viện video (xem handleShortcutPress) */}
        <View style={{ marginTop: sectionSpacing.quick }}>
          <HomeQuickActions onPressAction={handleShortcutPress} />
        </View>

        {/* Trạng thái của API Trang chủ: đang tải thì hiện vòng xoay, lỗi thì hiện nút "Thử lại".
            API banner và sản phẩm lỗi thì không báo ở đây */}
        {home.isLoading ? (
          <ActivityIndicator
            accessibilityLabel="Đang tải trang chủ"
            color={semanticColors.text.accent}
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

        {/* 2. Giải đấu sắp tới (đếm ngược). Dữ liệu: feed.upcoming từ API Trang chủ, không có thì ẩn.
            Bấm: màn chi tiết giải */}
        {feed?.upcoming ? (
          <View style={{ marginTop: sectionSpacing.card }}>
            <HomeUpcomingTournamentCard
              onPressTournament={onPressTournament}
              tournament={feed.upcoming}
            />
          </View>
        ) : null}

        {/* 3. Tổng kết giải vừa kết thúc. Dữ liệu: feed.recap từ API Trang chủ, không có thì ẩn.
            Bấm: màn chi tiết giải, mở sẵn tab Kết quả */}
        {recap ? (
          <View style={{ marginTop: sectionSpacing.card }}>
            <HomeRecentRecapCard
              onPressResults={onPressResults}
              recap={recap}
            />
          </View>
        ) : null}

        {/* 4. Carousel hero; đổi key khi banner từ server thay slide dự phòng để về lại slide đầu.
            Dữ liệu: API banner, chưa có thì dùng slide dự phòng có ảnh trong máy.
            Bấm: theo link của banner (giải, VĐV, shop, video hoặc trang web) */}
        <View style={{ marginTop: sectionSpacing.card }}>
          <HomeHeroCarousel
            key={home.slides[0].id}
            onInitialImageSettled={() => setCriticalContentSettled(true)}
            onPressSlide={onPressHeroSlide}
            slides={home.slides}
          />
        </View>

        {/* 5. Vé vào sân. Dữ liệu: ticketSessions của feature vé do MainNavigator truyền xuống, rỗng thì ẩn.
            Bấm: màn mua vé với buổi đã chọn */}
        {ticketSessions.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeEventTicketSection
              onPressChooseSeat={onPressChooseSeat}
              sessions={ticketSessions}
            />
          </View>
        ) : null}

        {/* 6. Video phát lại và highlight. Dữ liệu: feed.videos từ API Trang chủ, rỗng thì ẩn.
            Bấm: trình phát video, hoặc thư viện video khi bấm xem tất cả */}
        {feed?.videos.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeFeaturedVideoSection
              items={feed.videos}
              onPressAll={onPressAllVideos}
              onPressItem={onPressVideo}
            />
          </View>
        ) : null}

        {/* 7. VĐV nổi bật. Dữ liệu: feed.spotlight từ API Trang chủ, không có thì ẩn.
            Bấm: màn hành trình VĐV */}
        {feed?.spotlight ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeAthleteSpotlightCard
              onPressJourney={onPressAthlete}
              spotlight={feed.spotlight}
            />
          </View>
        ) : null}

        {/* 8. Sản phẩm từ shop. Dữ liệu: home.products từ API shop (tối đa 6 món), rỗng thì ẩn.
            Bấm: tab Shop */}
        {home.products.length ? (
          <View style={{ marginTop: sectionSpacing.section }}>
            <HomeProductsSection
              onOpenShop={onPressShop}
              onSelectProduct={onPressProduct}
              products={home.products}
            />
          </View>
        ) : null}

        {/* 9. Tin tức. Dữ liệu: feed.news từ API Trang chủ, rỗng thì ẩn.
            Bấm: hành trình VĐV hoặc chi tiết giải, tuỳ tin gắn với ai */}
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
    backgroundColor: semanticColors.background.canvas,
  },
  screen: {
    flex: 1,
  },
  content: {
    paddingBottom: 48,
  },
  band: {
    overflow: 'hidden',
  },
  bandContent: {
    paddingBottom: 10,
    paddingTop: 4,
  },
  error: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
  },
  errorText: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.body.regular,
    fontSize: 14,
  },
});
