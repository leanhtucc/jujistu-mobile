/**
 * Gốc điều hướng của app: App -> AppProviders -> RootNavigator (file này) -> Main / Auth.
 * Gồm hai lớp chồng nhau: AppNavigation (lớp dưới, các màn của app) và LoadingOverlay (lớp trên, màn loading).
 * Không làm ở đây: điều kiện tắt màn loading (xem `use-startup-readiness.ts`, ADR-0009).
 */
import { useAuthSession, type IUserProfile } from '@jujistu/features/auth';
import { semanticColors } from '@jujistu/shared/theme';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { NavigationFallback } from './NavigationFallback';
import { ROOT_ROUTES } from './routes';
import type { TRootStackParamList } from './types';
import {
  MIN_LOADING_VISIBLE_MS,
  useStartupReadiness,
  type IStartupReadiness,
} from './use-startup-readiness';

const Stack = createNativeStackNavigator<TRootStackParamList>();
// Theme tối, nền navy trùng với cửa sổ native và màn loading để không nháy màu khi chuyển cảnh
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: semanticColors.background.canvas,
    card: semanticColors.background.canvas,
  },
};

/**
 * Navigator gốc: quyết định lúc nào hiện lớp app, lúc nào hiện lớp loading.
 * Hai lớp có lúc cùng tồn tại: Home phải render bên dưới để báo sẵn sàng thì loading mới tắt.
 */
export function RootNavigator() {
  const { isInitializing, user } = useAuthSession();
  const sessionChecked = !isInitializing;
  // Kiểm tra phiên xong là một trong 5 điều kiện tắt màn loading
  const startup = useStartupReadiness(sessionChecked);
  const showLoading = !startup.isComplete;

  return (
    <View style={styles.root}>
      {sessionChecked ? <AppNavigation startup={startup} user={user} /> : null}
      {showLoading ? <LoadingOverlay startup={startup} /> : null}
    </View>
  );
}

interface IAppNavigationProps {
  readonly startup: IStartupReadiness;
  /** `null` là khách chưa đăng nhập. */
  readonly user: IUserProfile | null;
}

/** Lớp dưới: các màn của app. Khách và người đã đăng nhập dùng chung Main; khách có thêm stack Auth. */
function AppNavigation({ startup, user }: IAppNavigationProps) {
  const isGuest = user === null;

  return (
    <NavigationContainer
      fallback={<View style={styles.root} />}
      onReady={startup.onNavigationReady}
      theme={navigationTheme}
    >
      <Stack.Navigator
        initialRouteName={ROOT_ROUTES.MAIN}
        screenOptions={{
          contentStyle: styles.root,
          headerShown: false,
        }}
      >
        {/* Luôn có, kể cả khi đăng nhập hay đăng xuất, nên Home không bị dựng lại từ đầu */}
        <Stack.Screen name={ROOT_ROUTES.MAIN}>
          {() => (
            <MainNavigator onReady={startup.onDestinationReady} user={user} />
          )}
        </Stack.Screen>
        {/* Chỉ khách mới có; đăng nhập xong màn này tự bị gỡ và lộ lại Main bên dưới */}
        {isGuest ? (
          <Stack.Screen
            name={ROOT_ROUTES.AUTH}
            options={{ animation: 'slide_from_bottom' }}
          >
            {() => <AuthNavigator />}
          </Stack.Screen>
        ) : null}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/** Lớp trên: màn loading phủ kín màn hình, mờ dần khi khởi động xong. */
function LoadingOverlay({ startup }: { readonly startup: IStartupReadiness }) {
  return (
    <Animated.View
      style={[styles.loadingOverlay, { opacity: startup.overlayOpacity }]}
    >
      <NavigationFallback
        duration={MIN_LOADING_VISIBLE_MS}
        onReady={startup.onLoadingReady}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    backgroundColor: semanticColors.background.canvas,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  root: {
    backgroundColor: semanticColors.background.canvas,
    flex: 1,
  },
});
