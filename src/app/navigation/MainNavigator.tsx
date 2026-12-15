/**
 * Stack Main: màn tab (MainNavigationContent) và các màn chi tiết đẩy lên trên.
 * Luồng: RootNavigator -> MainNavigator -> MainNavigationContent/màn feature; không chứa logic nghiệp vụ.
 */
import { useLogout, type IUserProfile } from '@jujistu/features/auth';
import { HomeScreen } from '@jujistu/features/home';
import {
  VideoLibraryScreen,
  VideoPlayerScreen,
} from '@jujistu/features/videos';
import {
  ShopCheckoutScreen,
  ShopOrderDetailScreen,
  ShopOrdersScreen,
  ShopScreen,
} from '@jujistu/features/shop';
import {
  TournamentListScreen,
  TournamentDetailScreen,
} from '@jujistu/features/tournaments';
import {
  AthleteListScreen,
  AthleteJourneyScreen,
} from '@jujistu/features/athletes';
import {
  MissionScreen,
  useWallet,
  type TMissionAction,
} from '@jujistu/features/missions';
import {
  NotificationCenter,
  useNotifications,
  type TNotificationTarget,
} from '@jujistu/features/notifications';
import {
  TicketPurchaseScreen,
  MyTicketsScreen,
} from '@jujistu/features/tickets';
import { primitiveColors } from '@jujistu/shared/theme';
import { AppBottomNavigation, AppConfirmSheet, SignInGate } from '@jujistu/ui';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BOTTOM_NAVIGATION_ITEMS,
  type TBottomNavigationProductKey,
} from './bottom-navigation-items';
import { AUTH_ROUTES, MAIN_ROUTES, ROOT_ROUTES } from './routes';
import type { TMainStackParamList, TRootStackParamList } from './types';

const Stack = createNativeStackNavigator<TMainStackParamList>();

export interface IMainNavigatorProps {
  /** Ghi đè hành động đăng nhập; mặc định mở stack Auth ở màn Login. */
  readonly onLogin?: () => void;
  /** Gọi khi màn Home đã sẵn sàng. */
  readonly onReady?: () => void;
  readonly user?: IUserProfile | null;
}

interface IMainNavigationContentProps extends IMainNavigatorProps {
  readonly coins: number;
}

/**
 * Màn tab chính: 5 tab với bottom navigation, trung tâm thông báo và sheet xác nhận đăng xuất.
 * Tab đã mở được giữ mounted để không mất state khi chuyển tab.
 */
function MainNavigationContent({
  coins,
  onLogin,
  onReady,
  user,
}: IMainNavigationContentProps) {
  const insets = useSafeAreaInsets();
  // navigation của root (sang stack Auth) và của main (sang các màn trong stack này)
  const navigation =
    useNavigation<NativeStackNavigationProp<TRootStackParamList>>();
  const mainNavigation =
    useNavigation<NativeStackNavigationProp<TMainStackParamList>>();
  const [activeTab, setActiveTab] =
    useState<TBottomNavigationProductKey>('home');
  const notifications = useNotifications();
  // Tab đã ghé thăm vẫn được giữ mounted và chỉ bị ẩn, nên state của nó (tiến độ
  // nhiệm vụ, giỏ hàng, vị trí cuộn, bộ lọc) không mất khi chuyển tab.
  const [visited, setVisited] = useState<
    ReadonlySet<TBottomNavigationProductKey>
  >(() => new Set(['home']));

  useEffect(() => {
    setVisited(current =>
      current.has(activeTab) ? current : new Set(current).add(activeTab),
    );
  }, [activeTab]);

  // Render pane của một tab: chưa ghé thăm thì bỏ qua, đã ghé thăm mà không active thì ẩn bằng style
  const renderPane = (
    key: TBottomNavigationProductKey,
    node: React.ReactNode,
  ) =>
    visited.has(key) || activeTab === key ? (
      <View
        key={key}
        style={[styles.pane, activeTab === key ? null : styles.paneHidden]}
      >
        {node}
      </View>
    ) : null;

  // Điều hướng theo đích của thông báo: giải đấu mở màn chi tiết, còn lại đổi sang tab tương ứng
  const handleNotificationTarget = useCallback(
    (target: TNotificationTarget) => {
      if (target.type === 'tournament') {
        mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
          tournamentId: target.tournamentId,
          initialTab: target.tab,
        });
      } else {
        setActiveTab(target.type === 'missions' ? 'mission' : 'shop');
      }
    },
    [mainNavigation],
  );

  // Đăng nhập: ưu tiên onLogin từ ngoài, không có thì mở stack Auth ở màn Login
  const handleLogin = useCallback(() => {
    if (onLogin) {
      onLogin();
    } else {
      navigation.navigate(ROOT_ROUTES.AUTH, { screen: AUTH_ROUTES.LOGIN });
    }
  }, [navigation, onLogin]);

  // Đăng xuất phải qua sheet xác nhận; lỗi logout bị bỏ qua vì phần xử lý nằm trong useLogout
  const { logout } = useLogout();
  const [logoutConfirmVisible, setLogoutConfirmVisible] = useState(false);
  const handleConfirmLogout = useCallback(() => {
    setLogoutConfirmVisible(false);
    logout().catch(() => undefined);
  }, [logout]);

  const handleBottomNavigationPress = useCallback(
    (key: TBottomNavigationProductKey) => {
      setActiveTab(key);
    },
    [],
  );

  return (
    <View style={styles.root}>
      <View style={styles.screenContainer}>
        {renderPane(
          'home',
          <HomeScreen
            coinBalance={coins}
            hasUnreadNotifications={notifications.hasUnread}
            onLogin={handleLogin}
            onLogout={() => setLogoutConfirmVisible(true)}
            // Bài tin tức: tin về VĐV mở hành trình VĐV, các tin còn lại mở chi tiết giải đấu
            onPressNews={item => {
              if (item.id === 'news-ath-da') {
                mainNavigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, {
                  athleteId: 'Trần Đức Anh',
                });
              } else {
                mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                  tournamentId: item.id === 'news-hn26' ? 'hn' : 'nat26',
                  initialTab: item.id === 'news-hn26' ? undefined : 'Tổng sắp',
                });
              }
            }}
            onPressNotifications={notifications.open}
            onPressProduct={() => setActiveTab('shop')}
            onPressResults={() =>
              mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                tournamentId: 'nat26',
                initialTab: 'Kết quả',
              })
            }
            onPressTournament={() =>
              mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                tournamentId: 'hn',
              })
            }
            onPressAllVideos={() => mainNavigation.navigate(MAIN_ROUTES.VIDEOS)}
            onPressAthlete={() =>
              mainNavigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, {
                athleteId: 'Trần Đức Anh',
              })
            }
            onPressCoins={() => setActiveTab('mission')}
            // Slide hero: điều hướng theo actionType (shop, VĐV, video)
            onPressHeroSlide={slide => {
              if (slide.actionType === 'shop') setActiveTab('shop');
              else if (slide.actionType === 'athlete')
                mainNavigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, {
                  athleteId: 'Trần Đức Anh',
                });
              else if (slide.actionType === 'youtube')
                mainNavigation.navigate(MAIN_ROUTES.VIDEOS);
            }}
            onPressLive={() => mainNavigation.navigate(MAIN_ROUTES.VIDEOS)}
            onPressSchedule={() =>
              mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                tournamentId: 'nat26',
                initialTab: 'Lịch thi đấu',
              })
            }
            onPressShop={() => setActiveTab('shop')}
            // Lối tắt: đổi tab giải đấu hoặc mở màn kết quả, vé, video
            onPressShortcut={shortcut => {
              if (shortcut.key === 'tournaments') setActiveTab('tournament');
              else if (shortcut.key === 'results')
                mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                  tournamentId: 'nat26',
                  initialTab: 'Kết quả',
                });
              else if (shortcut.key === 'tickets')
                mainNavigation.navigate(MAIN_ROUTES.TICKETS, {
                  tournamentId: 'nat26',
                });
              else if (shortcut.key === 'videos')
                mainNavigation.navigate(MAIN_ROUTES.VIDEOS);
            }}
            onPressTickets={() =>
              mainNavigation.navigate(MAIN_ROUTES.TICKETS, {
                tournamentId: 'nat26',
              })
            }
            onPressVideo={video =>
              mainNavigation.navigate(MAIN_ROUTES.VIDEO_PLAYER, {
                videoId: video.id,
              })
            }
            onReady={onReady}
            user={user}
          />,
        )}
        {/* Shop, giải đấu, VĐV cần đăng nhập nên bọc SignInGate; Home và Nhiệm vụ tự xử lý khách */}
        {renderPane(
          'shop',
          <SignInGate kind="shop" onLogin={handleLogin} signedIn={!!user}>
            <ShopScreen
              onCheckout={() =>
                mainNavigation.navigate(MAIN_ROUTES.SHOP_CHECKOUT)
              }
            />
          </SignInGate>,
        )}
        {renderPane(
          'tournament',
          <SignInGate kind="tournament" onLogin={handleLogin} signedIn={!!user}>
            <TournamentListScreen
              onSelectTournament={tournamentId =>
                mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                  tournamentId,
                })
              }
            />
          </SignInGate>,
        )}
        {renderPane(
          'athletes',
          <SignInGate kind="athletes" onLogin={handleLogin} signedIn={!!user}>
            <AthleteListScreen
              onSelectAthlete={athleteId =>
                mainNavigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, {
                  athleteId,
                })
              }
            />
          </SignInGate>,
        )}
        {renderPane(
          'mission',
          <MissionScreen
            onLogin={handleLogin}
            // Hành động nhiệm vụ: chuyển sang tab VĐV hoặc shop, mặc định mở thư viện video
            onOpenAction={action => {
              if (action === 'VIEW_ATHLETE') {
                setActiveTab('athletes');
              } else if (action === 'BUY_PRODUCT') {
                setActiveTab('shop');
              } else {
                mainNavigation.navigate(MAIN_ROUTES.VIDEOS);
              }
            }}
            signedIn={!!user}
          />,
        )}
      </View>
      <AppBottomNavigation
        activeKey={activeTab}
        items={BOTTOM_NAVIGATION_ITEMS}
        onItemPress={handleBottomNavigationPress}
      />
      <View style={[styles.bottomInset, { height: insets.bottom }]} />
      <NotificationCenter
        items={notifications.items}
        onClose={notifications.close}
        onSelect={item => notifications.select(item, handleNotificationTarget)}
        visible={notifications.isOpen}
      />
      <AppConfirmSheet
        confirmLabel="Đăng xuất"
        message="Bạn có chắc muốn đăng xuất khỏi tài khoản?"
        onCancel={() => setLogoutConfirmVisible(false)}
        onConfirm={handleConfirmLogout}
        title="Đăng xuất"
        visible={logoutConfirmVisible}
      />
    </View>
  );
}

/**
 * Stack chính sau splash: màn tab (Home) cùng các màn chi tiết (shop, giải đấu, VĐV,
 * vé, video). Màn cần tài khoản được bọc SignInGate.
 */
export function MainNavigator({ onLogin, onReady, user }: IMainNavigatorProps) {
  // Số coin lấy một lần ở đây rồi truyền xuống màn tab (useWallet chỉ bật khi đã đăng nhập)
  const { coins } = useWallet(!!user);
  const rootNavigation =
    useNavigation<NativeStackNavigationProp<TRootStackParamList>>();
  // Lời nhắc đăng nhập của các màn trong stack: cùng đích với handleLogin của các tab
  const handleStackLogin = useCallback(() => {
    if (onLogin) {
      onLogin();
    } else {
      rootNavigation.navigate(ROOT_ROUTES.AUTH, { screen: AUTH_ROUTES.LOGIN });
    }
  }, [onLogin, rootNavigation]);

  return (
    <Stack.Navigator
      initialRouteName={MAIN_ROUTES.HOME}
      screenOptions={{
        animation: 'slide_from_right',
        animationDuration: 300,
        headerShown: false,
      }}
    >
      <Stack.Screen name={MAIN_ROUTES.HOME}>
        {() => (
          <MainNavigationContent
            coins={coins}
            onLogin={onLogin}
            onReady={onReady}
            user={user}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.SHOP}>
        {({ navigation }) => (
          <SignInGate
            kind="shop"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <ShopScreen
              onBack={() => navigation.goBack()}
              onCheckout={() => navigation.navigate(MAIN_ROUTES.SHOP_CHECKOUT)}
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.SHOP_ORDERS}>
        {({ navigation }) => (
          <SignInGate
            kind="orders"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <ShopOrdersScreen
              onBack={() => navigation.goBack()}
              onOpenOrder={code =>
                navigation.navigate(MAIN_ROUTES.SHOP_ORDER_DETAIL, { code })
              }
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.SHOP_ORDER_DETAIL}>
        {({ navigation, route }) => (
          <SignInGate
            kind="orders"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <ShopOrderDetailScreen
              code={route.params.code}
              onBack={() => navigation.goBack()}
              onPay={orderCode =>
                navigation.navigate(MAIN_ROUTES.SHOP_CHECKOUT, { orderCode })
              }
              onShop={() => navigation.pop(2)}
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.SHOP_CHECKOUT}>
        {({ navigation, route }) => (
          <SignInGate
            kind="orders"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <ShopCheckoutScreen
              orderCode={route.params?.orderCode}
              defaultName={user?.displayName}
              defaultPhone={user?.phone ?? undefined}
              onBack={() => navigation.goBack()}
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.TOURNAMENTS}>
        {({ navigation }) => (
          <SignInGate
            kind="tournament"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <TournamentListScreen
              onBack={() => navigation.goBack()}
              onSelectTournament={tournamentId =>
                navigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
                  tournamentId,
                })
              }
            />
          </SignInGate>
        )}
      </Stack.Screen>
      {/* Mỗi giải đấu và tab có id riêng: điều hướng với params mới phải mở màn mới,
          vì màn chi tiết giữ tab hiện tại trong state. */}
      <Stack.Screen
        getId={({ params }) =>
          `${params.tournamentId}:${params.initialTab ?? ''}`
        }
        name={MAIN_ROUTES.TOURNAMENT_DETAIL}
      >
        {({ navigation, route }) => (
          <SignInGate
            kind="tournament"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <TournamentDetailScreen
              initialTab={route.params.initialTab}
              onBack={() => navigation.goBack()}
              onPressAthlete={athleteId =>
                navigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, { athleteId })
              }
              onPressWatch={() => navigation.navigate(MAIN_ROUTES.VIDEOS)}
              tournamentId={route.params.tournamentId}
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.ATHLETES}>
        {({ navigation }) => (
          <SignInGate
            kind="athletes"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <AthleteListScreen
              onBack={() => navigation.goBack()}
              onSelectAthlete={athleteId =>
                navigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, { athleteId })
              }
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen
        getId={({ params }) => params?.athleteId}
        name={MAIN_ROUTES.ATHLETE_JOURNEY}
      >
        {({ navigation, route }) => (
          <SignInGate
            kind="athletes"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <AthleteJourneyScreen
              athleteId={route.params?.athleteId}
              onBack={() => navigation.goBack()}
              onPressVideo={() => navigation.navigate(MAIN_ROUTES.VIDEOS)}
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.MISSIONS}>
        {({ navigation }) => (
          <MissionScreen
            onBack={() => navigation.goBack()}
            onLogin={onLogin}
            onOpenAction={(action: TMissionAction) =>
              navigation.navigate(
                action === 'VIEW_ATHLETE'
                  ? MAIN_ROUTES.ATHLETES
                  : action === 'BUY_PRODUCT'
                  ? MAIN_ROUTES.SHOP
                  : MAIN_ROUTES.VIDEOS,
              )
            }
            signedIn={!!user}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.TICKETS}>
        {({ navigation, route }) => (
          <SignInGate
            kind="tickets"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <TicketPurchaseScreen
              initialZone={route.params?.zone}
              onBack={() => navigation.goBack()}
              onGoHome={() => navigation.navigate(MAIN_ROUTES.HOME)}
              onOpenMyTickets={() =>
                navigation.navigate(MAIN_ROUTES.MY_TICKETS)
              }
              tournamentId={route.params?.tournamentId}
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.MY_TICKETS}>
        {({ navigation }) => (
          <SignInGate
            kind="tickets"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <MyTicketsScreen
              onBack={() => navigation.goBack()}
              onBuyTicket={() =>
                navigation.navigate(MAIN_ROUTES.TICKETS, {
                  tournamentId: 'nat26',
                })
              }
            />
          </SignInGate>
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.VIDEOS}>
        {({ navigation }) => (
          <VideoLibraryScreen
            onBack={() => navigation.goBack()}
            onSelectVideo={videoId =>
              navigation.navigate(MAIN_ROUTES.VIDEO_PLAYER, { videoId })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name={MAIN_ROUTES.VIDEO_PLAYER}>
        {({ navigation, route }) => (
          <VideoPlayerScreen
            onBack={() => navigation.goBack()}
            videoId={route.params.videoId}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: primitiveColors.neutral[1000],
  },
  screenContainer: {
    flex: 1,
  },
  pane: {
    flex: 1,
  },
  paneHidden: {
    display: 'none',
  },
  bottomInset: {
    backgroundColor: primitiveColors.neutral[1000],
  },
});
