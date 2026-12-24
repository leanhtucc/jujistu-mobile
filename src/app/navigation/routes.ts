// Tên route của ba cấp navigator: root, auth và main
export const ROOT_ROUTES = {
  AUTH: 'Auth',
  MAIN: 'Main',
} as const;

export const AUTH_ROUTES = {
  WELCOME: 'Welcome',
  LOGIN: 'Login',
  REGISTER: 'Register',
} as const;

export const MAIN_ROUTES = {
  HOME: 'Home',
  PROFILE: 'Profile',
  SHOP: 'Shop',
  SHOP_CHECKOUT: 'ShopCheckout',
  SHOP_ORDERS: 'ShopOrders',
  SHOP_ORDER_DETAIL: 'ShopOrderDetail',
  TOURNAMENTS: 'Tournaments',
  TOURNAMENT_DETAIL: 'TournamentDetail',
  MATCH_SCORE: 'MatchScore',
  ATHLETES: 'Athletes',
  ATHLETE_JOURNEY: 'AthleteJourney',
  MISSIONS: 'Missions',
  REWARDS: 'Rewards',
  REDEMPTIONS: 'Redemptions',
  TICKETS: 'Tickets',
  MY_TICKETS: 'MyTickets',
  VIDEOS: 'Videos',
  VIDEO_PLAYER: 'VideoPlayer',
} as const;

export type TRootRouteName = (typeof ROOT_ROUTES)[keyof typeof ROOT_ROUTES];
export type TAuthRouteName = (typeof AUTH_ROUTES)[keyof typeof AUTH_ROUTES];
export type TMainRouteName = (typeof MAIN_ROUTES)[keyof typeof MAIN_ROUTES];
