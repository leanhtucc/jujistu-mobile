/**
 * Hợp đồng dữ liệu xác thực.
 * Theo identity service của backend (email + mật khẩu, JWT access token và refresh token xoay vòng).
 */

export interface IUserProfile {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly avatarUrl?: string | null;
  readonly phone?: string | null;
}

export interface IAuthSession {
  readonly user: IUserProfile;
  readonly accessToken: string;
  readonly refreshToken: string;
}

export type TAuthStatus =
  | { status: 'initializing' }
  | { status: 'guest' }
  | { status: 'authenticated'; user: IUserProfile };

export interface ILoginCredentials {
  readonly email: string;
  readonly password: string;
}

export interface IRegisterPayload {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
  readonly phone?: string;
}

export interface ITokenResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
}

/** Các trường hồ sơ fan tự sửa được; trường không đổi thì để trống. */
export interface IUpdateProfilePayload {
  readonly displayName?: string;
  readonly phone?: string;
  /** Link ảnh vừa upload; null là xóa ảnh. */
  readonly avatarUrl?: string | null;
}

/** File ảnh trên máy, đúng dạng FormData của React Native cần để gửi file. */
export interface IAvatarImage {
  readonly uri: string;
  readonly type: string;
  readonly name: string;
}
