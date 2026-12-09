/**
 * Centralized API endpoint paths dictionary grouped by domain.
 *
 * All network routes in JUJISTU must be referenced from here
 * rather than writing hardcoded path strings in feature services.
 */

export const AUTH_API_PATHS = {
  login: '/api/identity/auth/login',
  register: '/api/identity/auth/register',
  refreshToken: '/api/identity/auth/refresh',
  logout: '/api/identity/auth/logout',
  me: '/api/identity/me',
} as const;

export const COMMERCE_API_PATHS = {
  products: '/api/commerce/public/products',
  product: (id: string) => `/api/commerce/public/products/${id}`,
  cart: '/api/commerce/me/cart',
  cartItem: (variantId: number) => `/api/commerce/me/cart/items/${variantId}`,
  orders: '/api/commerce/me/orders',
  order: (code: string) => `/api/commerce/me/orders/${code}`,
  orderCheckout: (code: string) => `/api/commerce/me/orders/${code}/checkout`,
  orderCancel: (code: string) => `/api/commerce/me/orders/${code}/cancel`,
  orderComplete: (code: string) => `/api/commerce/me/orders/${code}/complete`,
} as const;

export const MISSION_API_PATHS = {
  missions: '/api/identity/me/missions',
  progress: (code: string) =>
    `/api/identity/me/missions/${encodeURIComponent(code)}/progress`,
  claim: (code: string) =>
    `/api/identity/me/missions/${encodeURIComponent(code)}/claim`,
  wallet: '/api/identity/me/wallet',
  streak: '/api/identity/me/streak',
  streakClaim: '/api/identity/me/streak/claim',
} as const;

export const TOURNAMENT_API_PATHS = {
  events: '/api/competition/public/events',
  schedule: (id: string) =>
    `/api/competition/public/events/${encodeURIComponent(id)}/schedule`,
} as const;

export const ATHLETE_API_PATHS = {
  athletes: '/api/competition/public/athletes',
  athlete: (id: string) =>
    `/api/competition/public/athletes/${encodeURIComponent(id)}`,
} as const;

export const USER_API_PATHS = {
  profile: '/api/users/profile',
  updateProfile: '/api/users/profile',
} as const;

export const SYSTEM_API_PATHS = {
  appVersion: '/api/system/app-version',
} as const;
