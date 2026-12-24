// Điểm vào công khai của tầng API dùng chung; feature chỉ import từ đây
export {
  apiRequest,
  apiClient,
  setApiAccessTokenProvider,
  setApiUnauthorizedHandler,
  buildApiUrl,
  getApiBaseUrl,
  SKIP_ACCESS_TOKEN_HEADER,
  SKIP_UNAUTHORIZED_HANDLER_HEADER,
} from './http-client';
export {
  AUTH_API_PATHS,
  COMMERCE_API_PATHS,
  MISSION_API_PATHS,
  REWARD_API_PATHS,
  ATHLETE_API_PATHS,
  TOURNAMENT_API_PATHS,
  SCORING_API_PATHS,
  HOME_API_PATHS,
  VIDEO_API_PATHS,
  SYSTEM_API_PATHS,
} from './paths';
export type { TApiEnvelope } from './schema';
export { ApiError, type TApiErrorBody, type TApiRequestOptions } from './types';
export { hasMockApiResponse, mockApiRequest } from './mock-api';
export {
  trackApiRequestActivity,
  getActiveApiRequestCount,
  suppressApiLoadingOverlay,
  getIsApiLoadingOverlaySuppressed,
  useActiveApiRequestCount,
  useIsApiLoadingOverlaySuppressed,
} from './request-activity';
export {
  ForbiddenError,
  NotFoundError,
  RateLimitError,
  ServerError,
  normalizeHttpError,
  normalizeNetworkError,
} from './api-error';
export { createQueryClient } from './query-client';
export { refreshAccessToken, resetRefreshState } from './refresh-token';
export {
  tokenManager,
  setTokenStorage,
  KeychainTokenStorage,
  InMemoryTokenStorage,
  type ITokenPair,
  type ITokenStorage,
} from './token-manager';
