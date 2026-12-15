/**
 * Gốc điều hướng của app: Main luôn có, Auth chỉ mount khi chưa đăng nhập.
 * Giữ màn loading (NavigationFallback) phủ trên cùng cho tới khi startup hoàn tất.
 */
import { useAuthState } from '@jujistu/features/auth';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { NavigationFallback } from './NavigationFallback';
import { ROOT_ROUTES } from './routes';
import type { TRootStackParamList } from './types';

// Thời gian tối thiểu màn loading hiển thị trước khi mờ dần
export const MIN_LOADING_VISIBLE_MS = 4000;

const Stack = createNativeStackNavigator<TRootStackParamList>();
// Theme tối, nền đen đồng bộ với màn loading để không nháy màu khi chuyển cảnh
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#000000',
    card: '#000000',
  },
};

/**
 * Navigator gốc: dựng NavigationContainer (Main + Auth) và phủ màn loading lên trên
 * cho tới khi mọi điều kiện khởi động đều sẵn sàng, rồi mờ dần màn loading.
 */
export function RootNavigator() {
  const { isInitializing, isAuthenticated, user } = useAuthState();
  // Các cờ sẵn sàng của quá trình khởi động; màn loading chỉ tắt khi tất cả đều true
  const [loadingReady, setLoadingReady] = useState(false);
  const [minimumVisibleElapsed, setMinimumVisibleElapsed] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);
  const [destinationReady, setDestinationReady] = useState(false);
  const [startupComplete, setStartupComplete] = useState(false);
  const loadingOpacity = useRef(new Animated.Value(1)).current;
  const transitionStartedRef = useRef(false);

  const handleLoadingReady = useCallback(() => setLoadingReady(true), []);
  const handleNavigationReady = useCallback(() => setNavigationReady(true), []);
  const handleDestinationReady = useCallback(
    () => setDestinationReady(true),
    [],
  );

  // Bắt đầu đếm thời gian hiển thị tối thiểu khi màn loading đã sẵn sàng
  useEffect(() => {
    if (!loadingReady) {
      return;
    }

    const timer = setTimeout(() => {
      setMinimumVisibleElapsed(true);
    }, MIN_LOADING_VISIBLE_MS);

    return () => clearTimeout(timer);
  }, [loadingReady]);

  // Khi auth, loading, navigation, màn đích và thời gian tối thiểu đều xong thì mờ dần màn loading
  useEffect(() => {
    const canTransition =
      !startupComplete &&
      !isInitializing &&
      loadingReady &&
      minimumVisibleElapsed &&
      navigationReady &&
      destinationReady;

    if (!canTransition || transitionStartedRef.current) {
      return;
    }

    // Đánh dấu đã bắt đầu để effect chạy lại không tạo animation thứ hai
    transitionStartedRef.current = true;

    const transition = Animated.timing(loadingOpacity, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
      toValue: 0,
      useNativeDriver: true,
    });

    transition.start(({ finished }) => {
      // Animation bị dừng giữa chừng thì mở khoá để effect có thể chạy lại
      if (finished) {
        setStartupComplete(true);
      } else {
        transitionStartedRef.current = false;
      }
    });

    return () => transition.stop();
  }, [
    destinationReady,
    isInitializing,
    loadingOpacity,
    loadingReady,
    minimumVisibleElapsed,
    navigationReady,
    startupComplete,
  ]);

  return (
    <View style={styles.root}>
      {/* Chỉ dựng navigation sau khi auth khởi tạo xong để biết có hiển thị stack Auth hay không */}
      {!isInitializing ? (
        <NavigationContainer
          fallback={<View style={styles.root} />}
          onReady={handleNavigationReady}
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
                  onReady={handleDestinationReady}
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
      {!startupComplete ? (
        <Animated.View
          style={[styles.loadingOverlay, { opacity: loadingOpacity }]}
        >
          <NavigationFallback
            duration={MIN_LOADING_VISIBLE_MS}
            onReady={handleLoadingReady}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    backgroundColor: '#000000',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  root: {
    backgroundColor: '#000000',
    flex: 1,
  },
});
