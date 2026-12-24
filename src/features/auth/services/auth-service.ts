/**
 * Gọi identity API cho auth: refresh, /me, ảnh đại diện, logout, login, register.
 * Hook (use-login, use-register, ...) -> auth-service (file này) -> apiRequest.
 * Chưa có xoá tài khoản vì backend chưa có route.
 */
import {
  apiRequest,
  AUTH_API_PATHS,
  SKIP_ACCESS_TOKEN_HEADER,
  SKIP_UNAUTHORIZED_HANDLER_HEADER,
} from '@jujistu/shared/services/api';

import type {
  IAvatarImage,
  ILoginCredentials,
  IRegisterPayload,
  ITokenResponse,
  IUpdateProfilePayload,
  IUserProfile,
} from '../types/auth.types';
import {
  parseAvatarUploadTarget,
  parseTokenData,
  parseUploadedImageUrl,
  parseUserProfile,
} from './auth-api.types';

// Upload ảnh trên mạng di động chậm hơn request JSON nên chờ lâu hơn mặc định 30 giây
const AVATAR_UPLOAD_TIMEOUT_MS = 60_000;

export interface IServiceRequestOptions {
  signal?: AbortSignal;
}

/** Đổi refresh token hợp lệ lấy cặp token mới; bỏ header Authorization và handler 401 để không bị lặp interceptor. */
export async function refreshSessionApi(
  refreshToken: string,
  options?: IServiceRequestOptions,
): Promise<ITokenResponse> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.refreshToken, {
    method: 'POST',
    body: { refresh_token: refreshToken },
    headers: {
      [SKIP_ACCESS_TOKEN_HEADER]: 'true',
      [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
    },
    signal: options?.signal,
  });

  return parseTokenData(response);
}

/** Lấy hồ sơ người dùng đang đăng nhập (GET /me). */
export async function getCurrentUserApi(
  options?: IServiceRequestOptions,
): Promise<IUserProfile> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.me, {
    method: 'GET',
    signal: options?.signal,
  });

  return parseUserProfile(response);
  // lấy ra : email, full_name, phone, id, status (nếu có) và đổi full_name thành displayName
}

/** Thu hồi phiên đăng nhập hiện tại trên server. */
export async function logoutApi(
  options?: IServiceRequestOptions,
): Promise<void> {
  await apiRequest<void>(AUTH_API_PATHS.logout, {
    method: 'POST',
    signal: options?.signal,
  });
}

/**
 * Xoá tài khoản (Luật 91/2025/QH15 Điều 14, NĐ 356/2025 Điều 5) cần route backend cho fan
 * nhưng chưa có. Ném lỗi rõ ràng thay vì báo thành công giả.
 */
export async function deleteAccountApi(): Promise<{
  success: boolean;
  message: string;
}> {
  throw new Error('Account deletion is not available on the backend yet.');
}

/** Đăng nhập email + mật khẩu; chỉ trả token, hồ sơ lấy bằng {@link getCurrentUserApi} sau khi đã lưu token. */
export async function loginApi(
  credentials: ILoginCredentials,
  options?: IServiceRequestOptions,
): Promise<ITokenResponse> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.login, {
    method: 'POST',
    body: { email: credentials.email, password: credentials.password },
    headers: {
      [SKIP_ACCESS_TOKEN_HEADER]: 'true', // tắt gắn header
      [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true', // không cần gọi handler 401 vì login không có token
    },
    signal: options?.signal,
  });

  return parseTokenData(response);
}

/** Tạo tài khoản fan; backend trả hồ sơ mà không có token nên nơi gọi phải đăng nhập sau đó. */
export async function registerApi(
  payload: IRegisterPayload,
  options?: IServiceRequestOptions,
): Promise<IUserProfile> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.register, {
    method: 'POST',
    body: {
      email: payload.email,
      password: payload.password,
      full_name: payload.fullName,
      ...(payload.phone ? { phone: payload.phone } : {}),
    },
    headers: {
      [SKIP_ACCESS_TOKEN_HEADER]: 'true',
      [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
    },
    signal: options?.signal,
  });

  return parseUserProfile(response);
}

/** Sửa hồ sơ người dùng đang đăng nhập (PATCH /me); backend trả về hồ sơ mới. */
export async function updateProfileApi(
  payload: IUpdateProfilePayload,
): Promise<IUserProfile> {
  const response = await apiRequest<unknown>(AUTH_API_PATHS.me, {
    method: 'PATCH',
    // Trường undefined bị JSON.stringify bỏ đi nên backend chỉ nhận trường đã đổi
    body: {
      full_name: payload.displayName,
      phone: payload.phone,
      avatar_url: payload.avatarUrl,
    },
  });
  return parseUserProfile(response);
}

/** Tải ảnh đại diện thẳng lên Cloudinary bằng chữ ký của backend; trả link để gửi vào {@link updateProfileApi}. */
export async function uploadAvatarApi(image: IAvatarImage): Promise<string> {
  // 1. Xin chữ ký từ identity
  const target = parseAvatarUploadTarget(
    await apiRequest<unknown>(AUTH_API_PATHS.avatarSignature, {
      method: 'POST',
    }),
  );

  // 2. Gửi file kèm nguyên các trường đã ký
  const form = new FormData();
  Object.entries(target.fields).forEach(([key, value]) =>
    form.append(key, value),
  );
  form.append('file', image);

  // Cloudinary là bên ngoài: không gửi access token, và 401 của họ không được làm mới hay xóa phiên của mình
  const response = await apiRequest<unknown>(target.uploadUrl, {
    method: 'POST',
    body: form,
    skipAuth: true,
    headers: { [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true' },
    timeoutMs: AVATAR_UPLOAD_TIMEOUT_MS,
  });
  return parseUploadedImageUrl(response);
}
