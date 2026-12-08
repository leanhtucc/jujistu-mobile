import {
  AuthBackground,
  LoginScreen,
  RegisterScreen,
  WelcomeScreen,
} from '@jujistu/features/auth';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AUTH_ROUTES } from './routes';
import type { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export interface AuthNavigatorProps {
  readonly onReady?: () => void;
}

export function AuthNavigator({ onReady }: AuthNavigatorProps) {
  return (
    <AuthBackground onReady={onReady}>
      <Stack.Navigator
        initialRouteName={AUTH_ROUTES.LOGIN}
        screenOptions={{
          // Screens slide over the shared AuthBackground, so the background itself never moves.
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
