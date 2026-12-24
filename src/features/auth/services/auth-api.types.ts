/**
 * Định dạng dữ liệu auth trên đường truyền (identity service) và ánh xạ sang model của feature.
 * auth-service -> apiRequest -> parse* (file này) -> feature types.
 * Kiểm tra DTO snake_case ở ranh giới; không gọi HTTP ở đây.
 */
import type { ITokenResponse, IUserProfile } from '../types/auth.types';

/** Body của POST /auth/login và /auth/refresh; `refresh_expires_at` là epoch tính bằng mili giây. */
export type TAuthTokenDataDto = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_at: number;
};

/** Body của GET /me và POST /auth/register. */
export type TUserProfileDataDto = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  /** POST /auth/register không trả trường này. */
  avatar_url?: string | null;
  status?: string;
};

/** Chữ ký upload ảnh đã parse: nơi gửi và các trường phải gửi kèm file. */
export interface IAvatarUploadTarget {
  readonly uploadUrl: string;
  readonly fields: Readonly<Record<string, string>>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(
  data: Record<string, unknown>,
  key: string,
  what: string,
): string {
  const value = data[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Malformed ${what}: ${key} is missing or empty.`);
  }
  return value;
}

/** Parse response login/refresh thành cặp token mà phiên lưu; thiếu trường thì ném lỗi. */
export function parseTokenData(value: unknown): ITokenResponse {
  if (!isRecord(value)) {
    throw new Error('Malformed token response: expected an object.');
  }

  return {
    accessToken: requireString(value, 'access_token', 'token response'),
    refreshToken: requireString(value, 'refresh_token', 'token response'),
  };
}

/** Parse response /me hoặc register; `full_name` được đổi thành `displayName`. */
export function parseUserProfile(value: unknown): IUserProfile {
  if (!isRecord(value)) {
    throw new Error('Malformed user profile response: expected an object.');
  }

  return {
    id: requireString(value, 'id', 'user profile'),
    email: requireString(value, 'email', 'user profile'),
    displayName: requireString(value, 'full_name', 'user profile'),
    phone: typeof value.phone === 'string' ? value.phone : null,
    avatarUrl:
      typeof value.avatar_url === 'string' && value.avatar_url
        ? value.avatar_url
        : null,
  };
}

/** Parse response xin chữ ký upload; mọi trường trừ `upload_url`, `max_bytes` được gửi nguyên cho Cloudinary. */
export function parseAvatarUploadTarget(value: unknown): IAvatarUploadTarget {
  if (!isRecord(value)) {
    throw new Error('Malformed avatar signature: expected an object.');
  }
  requireString(value, 'signature', 'avatar signature');

  return {
    uploadUrl: requireString(value, 'upload_url', 'avatar signature'),
    fields: Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== 'upload_url' && key !== 'max_bytes')
        .map(([key, field]) => [key, String(field)]),
    ),
  };
}

/** Lấy link ảnh (`secure_url`) từ response upload của Cloudinary. */
export function parseUploadedImageUrl(value: unknown): string {
  if (!isRecord(value)) {
    throw new Error('Malformed upload response: expected an object.');
  }
  return requireString(value, 'secure_url', 'upload response');
}
