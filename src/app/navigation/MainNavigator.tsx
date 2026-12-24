/**
 * Stack Main: màn tab (MainNavigationContent) và các màn chi tiết đẩy lên trên.
 * Luồng: RootNavigator -> MainNavigator -> MainNavigationContent/màn feature; không chứa logic nghiệp vụ.
 */
import {
  ProfileScreen,
  useLogout,
  type IUserProfile,
} from '@jujistu/features/auth';
import { HomeScreen } from '@jujistu/features/home';
import {
  VideoLibraryScreen,
  VideoPlayerScreen,
} from '@jujistu/features/videos';
import {
  hasPendingShopOrder,
  ShopCheckoutScreen,
  ShopOrderDetailScreen,
  ShopOrdersScreen,
  ShopScreen,
} from '@jujistu/features/shop';
import {
  MatchScoreScreen,
  TournamentListScreen,
  TournamentDetailScreen,
} from '@jujistu/features/tournaments';
import {
  AthleteListScreen,
  AthleteJourneyScreen,
} from '@jujistu/features/athletes';
import {
  MissionScreen,
  RedemptionsScreen,
  RewardsScreen,
  useWallet,
  type TMissionAction,
} from '@jujistu/features/missions';
import {
  NotificationCenter,
  useNotifications,
  type IUseNotificationsResult,
  type TNotificationTarget,
} from '@jujistu/features/notifications';
import {
  hasPendingTicketOrder,
  TicketPurchaseScreen,
  MyTicketsScreen,
  useTicketHighlights,
} from '@jujistu/features/tickets';
import { ScreenActiveProvider } from '@jujistu/shared/hooks/use-screen-active';
import { semanticColors } from '@jujistu/shared/theme';
import { AppBottomNavigation, AppConfirmSheet, SignInGate } from '@jujistu/ui';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BOTTOM_NAVIGATION_ITEMS,
  type TBottomNavigationProductKey,
} from './bottom-navigation-items';
import { AUTH_ROUTES, MAIN_ROUTES, ROOT_ROUTES } from './routes';
import type { TMainStackParamList, TRootStackParamList } from './types';

const Stack = createNativeStackNavigator<TMainStackParamList>();

/** Màn Hồ sơ hỏi trước khi xóa tài khoản: còn đơn hàng hoặc đơn vé chờ thanh toán không. */
async function hasPendingOrder(): Promise<boolean> {
  const pending = await Promise.all([
    hasPendingShopOrder(),
    hasPendingTicketOrder(),
  ]);
  return pending.includes(true);
}

export interface IMainNavigatorProps {
  /** Ghi đè hành động đăng nhập; mặc định mở stack Auth ở màn Login. */
  readonly onLogin?: () => void;
  /** Gọi khi màn Home đã sẵn sàng. */
  readonly onReady?: () => void;
  readonly user?: IUserProfile | null;
}

interface IMainNavigationContentProps extends IMainNavigatorProps {
  readonly coins: number;
  readonly notifications: IUseNotificationsResult;
  readonly onNotificationTarget: (target: TNotificationTarget) => void;
}

/**
 * Màn tab chính: 5 tab với bottom navigation, trung tâm thông báo và sheet xác nhận đăng xuất.
 * Tab đã mở được giữ mounted để không mất state khi chuyển tab; nội dung từng tab được memo
 * nên bấm tab chỉ đổi style ẩn/hiện, không render lại các tab còn lại.
 */
function MainNavigationContent({
  coins,
  notifications,
  onLogin,
  onNotificationTarget,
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
  // false khi có màn chi tiết đẩy lên trên màn tab
  const isFocused = useIsFocused();
  const ticketSessions = useTicketHighlights();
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
        <ScreenActiveProvider value={isFocused && activeTab === key}>
          {node}
        </ScreenActiveProvider>
      </View>
    ) : null;

  const openTournament = useCallback(
    (tournamentId: string, initialTab?: 'Lịch thi đấu' | 'Kết quả') =>
      mainNavigation.navigate(MAIN_ROUTES.TOURNAMENT_DETAIL, {
        tournamentId,
        initialTab,
      }),
    [mainNavigation],
  );
  const openAthlete = useCallback(
    (athleteId: string) =>
      mainNavigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, { athleteId }),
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

  // Nội dung các tab. Deps không được chứa `activeTab`: mỗi lần bấm tab, element giữ nguyên
  // tham chiếu nên React bỏ qua các tab đang ẩn. Component cần biết tab có đang hiện thì dùng useScreenActive.
  const signedIn = !!user; // check xem user có dữ liệu hay không để xác định trạng thái đăng nhập
  const { hasUnread, open: openNotifications } = notifications;
  const homeContent = useMemo(
    () => (
      <HomeScreen
        coinBalance={coins}
        hasUnreadNotifications={hasUnread}
        onLogin={handleLogin}
        onLogout={() => setLogoutConfirmVisible(true)}
        // Bài tin tức: tin về VĐV mở hành trình VĐV, các tin còn lại mở giải đấu của tin
        onPressNews={item => {
          if (item.athleteId) {
            openAthlete(item.athleteId);
          } else if (item.tournamentId) {
            openTournament(
              item.tournamentId,
              item.isResult ? 'Kết quả' : undefined,
            );
          }
        }}
        onPressNotifications={openNotifications}
        onPressProduct={() => setActiveTab('shop')}
        onPressProfile={() => mainNavigation.navigate(MAIN_ROUTES.PROFILE)}
        onPressResults={recap => openTournament(recap.id, 'Kết quả')}
        onPressTournament={tournament => openTournament(tournament.id)}
        onPressAllVideos={() => mainNavigation.navigate(MAIN_ROUTES.VIDEOS)}
        onPressAthlete={athlete => openAthlete(athlete.id)}
        onPressCoins={() => setActiveTab('mission')}
        // Slide hero: điều hướng theo link ban tổ chức gắn cho banner
        onPressHeroSlide={({ link }) => {
          if (link?.type === 'shop') setActiveTab('shop');
          else if (link?.type === 'videos')
            mainNavigation.navigate(MAIN_ROUTES.VIDEOS);
          else if (link?.type === 'athlete') openAthlete(link.id);
          else if (link?.type === 'tournament') openTournament(link.id);
          else if (link?.type === 'url')
            Linking.openURL(link.url).catch(() => undefined);
        }}
        onPressSchedule={() => setActiveTab('tournament')}
        onPressShop={() => setActiveTab('shop')}
        onPressChooseSeat={session =>
          mainNavigation.navigate(MAIN_ROUTES.TICKETS, {
            sessionId: Number(session.id),
          })
        }
        onPressTickets={() => mainNavigation.navigate(MAIN_ROUTES.TICKETS, {})}
        onPressVideo={video =>
          mainNavigation.navigate(MAIN_ROUTES.VIDEO_PLAYER, {
            videoId: video.id,
          })
        }
        onReady={onReady}
        ticketSessions={ticketSessions}
        user={user}
      />
    ),
    [
      coins,
      handleLogin,
      hasUnread,
      mainNavigation,
      onReady,
      openAthlete,
      openNotifications,
      openTournament,
      ticketSessions,
      user,
    ],
  );
  // Shop, giải đấu, VĐV cần đăng nhập nên bọc SignInGate; Home và Nhiệm vụ tự xử lý khách
  const shopContent = useMemo(
    () => (
      <SignInGate kind="shop" onLogin={handleLogin} signedIn={signedIn}>
        <ShopScreen
          onCheckout={() => mainNavigation.navigate(MAIN_ROUTES.SHOP_CHECKOUT)}
          onOpenOrders={() => mainNavigation.navigate(MAIN_ROUTES.SHOP_ORDERS)}
        />
      </SignInGate>
    ),
    [handleLogin, mainNavigation, signedIn],
  );
  const tournamentContent = useMemo(
    () => (
      <SignInGate kind="tournament" onLogin={handleLogin} signedIn={signedIn}>
        <TournamentListScreen onSelectTournament={id => openTournament(id)} />
      </SignInGate>
    ),
    [handleLogin, openTournament, signedIn],
  );
  const athletesContent = useMemo(
    () => (
      <SignInGate kind="athletes" onLogin={handleLogin} signedIn={signedIn}>
        <AthleteListScreen onSelectAthlete={openAthlete} />
      </SignInGate>
    ),
    [handleLogin, openAthlete, signedIn],
  );
  const missionContent = useMemo(
    () => (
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
        onOpenRewards={() => mainNavigation.navigate(MAIN_ROUTES.REWARDS)}
        signedIn={signedIn}
      />
    ),
    [handleLogin, mainNavigation, signedIn],
  );

  return (
    <View style={styles.root}>
      <View style={styles.screenContainer}>
        {renderPane('home', homeContent)}
        {renderPane('shop', shopContent)}
        {renderPane('tournament', tournamentContent)}
        {renderPane('athletes', athletesContent)}
        {renderPane('mission', missionContent)}
      </View>
      <AppBottomNavigation
        activeKey={activeTab}
        items={BOTTOM_NAVIGATION_ITEMS}
        onItemPress={handleBottomNavigationPress}
      />
      <View style={[styles.bottomInset, { height: insets.bottom }]} />
      <NotificationCenter
        isError={notifications.isError}
        isLoading={notifications.isLoading}
        items={notifications.items}
        onClose={notifications.close}
        onRemove={notifications.remove}
        onRemoveAll={notifications.removeAll}
        onRetry={notifications.retry}
        push={notifications.push}
        onSelect={item => notifications.select(item, onNotificationTarget)}
        onUndoRemove={notifications.undoRemove}
        undoCount={notifications.undoCount}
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

/** Báo cho màn bên trong biết nó có đang bị màn khác che không, vì màn bị che vẫn chạy ngầm. */
function ActiveWhenFocused({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const isFocused = useIsFocused();
  return (
    <ScreenActiveProvider value={isFocused}>{children}</ScreenActiveProvider>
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

  // Điều hướng theo đích của thông báo: hồ sơ VĐV hoặc màn chi tiết giải ở tab tương ứng
  const handleNotificationTarget = useCallback(
    (target: TNotificationTarget) =>
      rootNavigation.navigate(
        ROOT_ROUTES.MAIN,
        target.type === 'tournament'
          ? {
              screen: MAIN_ROUTES.TOURNAMENT_DETAIL,
              params: {
                tournamentId: target.tournamentId,
                initialTab: target.tab,
              },
            }
          : {
              screen: MAIN_ROUTES.ATHLETE_JOURNEY,
              params: { athleteId: target.athleteId },
            },
      ),
    [rootNavigation],
  );

  // Đặt ở đây vì chuông (màn tab) và nút theo dõi (màn chi tiết giải) dùng chung một trạng thái.
  // Chuông chỉ có ở header của người đã đăng nhập nên khách không cần tải thông báo;
  // bấm thông báo đẩy đi cùng đường điều hướng với bấm trong trung tâm thông báo
  const notifications = useNotifications(
    user?.id ?? null,
    handleNotificationTarget,
  );
  const { push } = notifications;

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
            coins={coins} // lấy xu một lần ở đây rồi truyền xuống màn tab (useWallet chỉ bật khi đã đăng nhập)
            notifications={notifications}
            onLogin={onLogin} // ghi đè hành động đăng nhập; mặc định mở stack Auth ở màn Login
            onNotificationTarget={handleNotificationTarget}
            onReady={onReady}
            user={user}
          />
        )}
      </Stack.Screen>
      {/* Chỉ có khi đã đăng nhập; đăng xuất thì màn này tự bị gỡ */}
      {user ? (
        <Stack.Screen name={MAIN_ROUTES.PROFILE}>
          {({ navigation }) => (
            <ProfileScreen
              goBack={() => navigation.goBack()}
              hasPendingOrder={hasPendingOrder}
              user={user}
            />
          )}
        </Stack.Screen>
      ) : null}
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
              onOpenOrders={() => navigation.navigate(MAIN_ROUTES.SHOP_ORDERS)}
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
            <ActiveWhenFocused>
              {/* màn khác che thì ngừng hỏi lại lịch */}
              <TournamentDetailScreen
                initialTab={route.params.initialTab}
                onBack={() => navigation.goBack()}
                onPressAthlete={athleteId =>
                  navigation.navigate(MAIN_ROUTES.ATHLETE_JOURNEY, {
                    athleteId,
                  })
                }
                onPressMatch={matchId =>
                  navigation.navigate(MAIN_ROUTES.MATCH_SCORE, {
                    matchId,
                    tournamentId: route.params.tournamentId,
                  })
                }
                onPressWatch={() => navigation.navigate(MAIN_ROUTES.VIDEOS)}
                follow={
                  push.isSupported
                    ? {
                        isFollowing: push.isFollowing(
                          route.params.tournamentId,
                        ),
                        isBlocked: push.isBlocked,
                        onToggle: () =>
                          push.toggleFollow(route.params.tournamentId),
                      }
                    : undefined
                }
                tournamentId={route.params.tournamentId}
              />
            </ActiveWhenFocused>
          </SignInGate>
        )}
      </Stack.Screen>
      {/* Mỗi trận một id riêng để mở trận khác là một màn mới, không lẫn điểm trận cũ */}
      <Stack.Screen
        getId={({ params }) => String(params.matchId)}
        name={MAIN_ROUTES.MATCH_SCORE}
      >
        {({ navigation, route }) => (
          <SignInGate
            kind="tournament"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <ActiveWhenFocused>
              {/* màn khác che thì ngắt socket */}
              <MatchScoreScreen
                matchId={route.params.matchId}
                onBack={() => navigation.goBack()}
                tournamentId={route.params.tournamentId}
              />
            </ActiveWhenFocused>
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
            onOpenRewards={() => navigation.navigate(MAIN_ROUTES.REWARDS)}
            signedIn={!!user}
          />
        )}
      </Stack.Screen>
      {/* Chỉ có khi đã đăng nhập; đăng xuất thì hai màn này tự bị gỡ */}
      {user ? (
        <Stack.Screen name={MAIN_ROUTES.REWARDS}>
          {({ navigation }) => (
            <RewardsScreen
              onBack={() => navigation.goBack()}
              onOpenHistory={() => navigation.navigate(MAIN_ROUTES.REDEMPTIONS)}
              userId={user.id}
            />
          )}
        </Stack.Screen>
      ) : null}
      {user ? (
        <Stack.Screen name={MAIN_ROUTES.REDEMPTIONS}>
          {({ navigation }) => (
            <RedemptionsScreen
              onBack={() => navigation.goBack()}
              userId={user.id}
            />
          )}
        </Stack.Screen>
      ) : null}
      <Stack.Screen name={MAIN_ROUTES.TICKETS}>
        {({ navigation, route }) => (
          <SignInGate
            kind="tickets"
            onBack={() => navigation.goBack()}
            onLogin={handleStackLogin}
            signedIn={!!user}
          >
            <TicketPurchaseScreen
              initialSessionId={route.params?.sessionId}
              onBack={() => navigation.goBack()}
              onGoHome={() => navigation.navigate(MAIN_ROUTES.HOME)}
              onOpenMyTickets={() =>
                navigation.navigate(MAIN_ROUTES.MY_TICKETS)
              }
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
              onBuyTicket={() => navigation.navigate(MAIN_ROUTES.TICKETS, {})}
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
            // replace để video cũ dừng hẳn và nút Quay lại vẫn về màn trước trình phát
            onSelectVideo={videoId =>
              navigation.replace(MAIN_ROUTES.VIDEO_PLAYER, { videoId })
            }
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
    backgroundColor: semanticColors.background.canvas,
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
    backgroundColor: semanticColors.background.canvasDeep,
  },
});
