/**
 * Từ điển path API tập trung, nhóm theo domain.
 * Mọi route mạng trong JUJISTU phải lấy từ đây, không viết cứng chuỗi path trong feature service.
 */

export const AUTH_API_PATHS = {
  login: '/api/identity/auth/login',
  register: '/api/identity/auth/register',
  refreshToken: '/api/identity/auth/refresh',
  logout: '/api/identity/auth/logout',
  me: '/api/identity/me',
  avatarSignature: '/api/identity/me/avatar/signature',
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
  ticketSessions: '/api/commerce/public/ticket-sessions',
  ticketOrders: '/api/commerce/me/ticket-orders',
  ticketOrder: (code: string) => `/api/commerce/me/ticket-orders/${code}`,
  ticketOrderCheckout: (code: string) =>
    `/api/commerce/me/ticket-orders/${code}/checkout`,
  ticketOrderCancel: (code: string) =>
    `/api/commerce/me/ticket-orders/${code}/cancel`,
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

export const REWARD_API_PATHS = {
  rewards: '/api/identity/public/rewards',
  redeem: (id: number) => `/api/identity/me/rewards/${id}/redeem`,
  redemptions: '/api/identity/me/redemptions',
} as const;

export const TOURNAMENT_API_PATHS = {
  events: '/api/competition/public/events',
  schedule: (id: string) =>
    `/api/competition/public/events/${encodeURIComponent(id)}/schedule`,
  results: (id: string) =>
    `/api/competition/public/events/${encodeURIComponent(id)}/results`,
  categories: (id: string) =>
    `/api/competition/public/events/${encodeURIComponent(id)}/categories`,
  bracket: (categoryId: number) =>
    `/api/competition/public/categories/${categoryId}/bracket`,
  announcements: (id: string) =>
    `/api/competition/public/events/${encodeURIComponent(id)}/announcements`,
} as const;

export const SCORING_API_PATHS = {
  matchScore: (matchId: number) =>
    `/api/scoring/public/matches/${matchId}/score`,
  /** Đường kênh Socket.IO, truyền vào option `path` chứ không ghép vào URL. */
  socket: '/api/scoring/socket.io',
} as const;

export const HOME_API_PATHS = {
  feed: '/api/competition/public/home',
  banners: '/api/competition/public/banners',
} as const;

export const VIDEO_API_PATHS = {
  videos: '/api/competition/public/videos',
  view: (id: string) =>
    `/api/competition/public/videos/${encodeURIComponent(id)}/view`,
} as const;

export const ATHLETE_API_PATHS = {
  athletes: '/api/competition/public/athletes',
  disciplines: '/api/competition/public/athletes/disciplines',
  athlete: (id: string) =>
    `/api/competition/public/athletes/${encodeURIComponent(id)}`,
} as const;

export const SYSTEM_API_PATHS = {
  appVersion: '/api/system/app-version',
} as const;
