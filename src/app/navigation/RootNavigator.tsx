/**
 * Gốc điều hướng của app: App -> AppProviders -> RootNavigator (file này) -> Main / Auth.
 * Main luôn có (khách vẫn dùng được), Auth chỉ mount khi chưa đăng nhập.
 * Không làm ở đây: điều kiện tắt màn loading (xem `use-startup-readiness.ts`, ADR-0009).
 */
import { useAuthSession } from '@jujistu/features/auth';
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
 * Navigator gốc: đọc phiên đăng nhập, dựng NavigationContainer (Main + Auth nếu là khách)
 * và phủ màn loading lên trên cho tới khi useStartupReadiness báo xong.
 */
export function RootNavigator() {
  // Phiên đăng nhập: đang khởi tạo / đã đăng nhập / khách
  const { isInitializing, isAuthenticated, user } = useAuthSession();
  // Tín hiệu auth là một trong 5 điều kiện tắt màn loading
  const startup = useStartupReadiness(!isInitializing);

  return (
    <View style={styles.root}>
      {/* Chỉ dựng navigation sau khi auth khởi tạo xong để biết có hiển thị stack Auth hay không */}
      {!isInitializing ? (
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
            <Stack.Screen name={ROOT_ROUTES.MAIN}>
              {() => (
                <MainNavigator
                  onReady={startup.onDestinationReady}
                  user={isAuthenticated && user ? user : null}
                />
              )}
            </Stack.Screen>
            {/* Stack Auth chỉ tồn tại khi chưa đăng nhập; đăng nhập xong sẽ tự gỡ khỏi navigator */}
            {!isAuthenticated ? (
              <Stack.Screen
                name={ROOT_ROUTES.AUTH}
                options={{ animation: 'slide_from_bottom' }}
              >
                {() => <AuthNavigator />}
              </Stack.Screen>
            ) : null}
          </Stack.Navigator>
        </NavigationContainer>
      ) : null}

      {/* Màn loading phủ toàn màn hình cho tới khi startup hoàn tất */}
      {!startup.isComplete ? (
        <Animated.View
          style={[styles.loadingOverlay, { opacity: startup.overlayOpacity }]}
        >
          <NavigationFallback
            duration={MIN_LOADING_VISIBLE_MS}
            onReady={startup.onLoadingReady}
          />
        </Animated.View>
      ) : null}
    </View>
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
