import {
  AUTH_ROUTES,
  MAIN_ROUTES,
  ROOT_ROUTES,
} from '@jujistu/app/navigation/routes';
import type {
  TAuthStackParamList,
  TMainStackParamList,
  TRootStackParamList,
} from '@jujistu/app/navigation/types';

describe('navigation contract', () => {
  it('defines stable root route names for auth and main navigators', () => {
    const authRoute: keyof TRootStackParamList = ROOT_ROUTES.AUTH;
    const mainRoute: keyof TRootStackParamList = ROOT_ROUTES.MAIN;

    expect(authRoute).toBe('Auth');
    expect(mainRoute).toBe('Main');
    expect(Object.values(ROOT_ROUTES)).toEqual(['Auth', 'Main']);
  });

  it('defines stable auth route names', () => {
    const welcomeRoute: keyof TAuthStackParamList = AUTH_ROUTES.WELCOME;
    const loginRoute: keyof TAuthStackParamList = AUTH_ROUTES.LOGIN;

    expect(welcomeRoute).toBe('Welcome');
    expect(loginRoute).toBe('Login');
    expect(Object.values(AUTH_ROUTES)).toEqual([
      'Welcome',
      'Login',
      'Register',
    ]);
  });

  it('defines stable main route names', () => {
    const homeRoute: keyof TMainStackParamList = MAIN_ROUTES.HOME;

    expect(homeRoute).toBe('Home');
    expect(Object.values(MAIN_ROUTES)).toEqual([
      'Home',
      'Profile',
      'Shop',
      'ShopCheckout',
      'ShopOrders',
      'ShopOrderDetail',
      'Tournaments',
      'TournamentDetail',
      'MatchScore',
      'Athletes',
      'AthleteJourney',
      'Missions',
      'Rewards',
      'Redemptions',
      'Tickets',
      'MyTickets',
      'Videos',
      'VideoPlayer',
    ]);
  });
});
