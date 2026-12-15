import {
  AuthBackground,
  LoginScreen,
  RegisterScreen,
  WelcomeScreen,
} from '@jujistu/features/auth';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AUTH_ROUTES } from './routes';
import type { TAuthStackParamList } from './types';

const Stack = createNativeStackNavigator<TAuthStackParamList>();

export interface IAuthNavigatorProps {
  /** Gọi khi AuthBackground đã sẵn sàng hiển thị. */
  readonly onReady?: () => void;
}

/** Stack đăng nhập (Welcome, Login, Register) chạy trên AuthBackground dùng chung. */
export function AuthNavigator({ onReady }: IAuthNavigatorProps) {
  return (
    <AuthBackground onReady={onReady}>
      <Stack.Navigator
        initialRouteName={AUTH_ROUTES.LOGIN}
        screenOptions={{
          // Màn hình trượt đè lên AuthBackground dùng chung nên nền không bao giờ chuyển động
          animation: 'slide_from_right',
          animationDuration: 300,
          contentStyle: { backgroundColor: 'transparent' },
          headerShown: false,
        }}
      >
        <Stack.Screen name={AUTH_ROUTES.WELCOME}>
          {({ navigation }) => (
            <WelcomeScreen
              onLogin={() => navigation.navigate(AUTH_ROUTES.LOGIN)}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name={AUTH_ROUTES.LOGIN}>
          {({ navigation }) => (
            <LoginScreen
              onBack={() => {
                // Quay lại màn trước; nếu stack auth chỉ còn màn này thì thoát ra navigator cha
                if (navigation.canGoBack()) {
                  navigation.goBack();
                } else {
                  navigation.getParent()?.goBack();
                }
              }}
              onRegister={() => navigation.navigate(AUTH_ROUTES.REGISTER)}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name={AUTH_ROUTES.REGISTER}>
          {({ navigation }) => (
            <RegisterScreen
              onLogin={() =>
                navigation.canGoBack()
                  ? navigation.goBack()
                  : navigation.navigate(AUTH_ROUTES.LOGIN)
              }
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </AuthBackground>
  );
}
