/**
 * Maps backend auth failures to Vietnamese copy the screens can show as-is.
 * Backend codes (`INVALID_CREDENTIALS`, `LOGIN_LOCKED`, `AUTH_UNAVAILABLE`) arrive as the
 * error message; anything unknown falls back to a generic line so raw codes never reach the UI.
 */
const MESSAGES_BY_CODE: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng',
  // Backend lock window is 10 minutes (LOGIN_LOCK_SECONDS).
  LOGIN_LOCKED: 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút',
  AUTH_UNAVAILABLE: 'Hệ thống đang bận. Vui lòng thử lại sau',
  EMAIL_EXISTS: 'Email này đã được đăng ký. Vui lòng đăng nhập',
};

const FALLBACK_MESSAGES = {
  login: 'Không thể đăng nhập. Vui lòng thử lại',
  register: 'Không thể đăng ký. Email có thể đã được sử dụng',
};

/** Returns a user-facing error; network failures keep a connection-specific line. */
export function toAuthError(
  error: unknown,
  action: 'login' | 'register' = 'login',
): Error {
  const message = error instanceof Error ? error.message : '';
  const known = MESSAGES_BY_CODE[message];
  if (known) {
    return new Error(known);
  }
  if (error instanceof Error && error.name === 'NetworkError') {
    return new Error('Không có kết nối mạng. Vui lòng kiểm tra lại');
  }
  return new Error(FALLBACK_MESSAGES[action]);
}
