/**
 * Đổi lỗi auth từ backend thành câu tiếng Việt để màn hình hiển thị nguyên văn.
 * Mã backend (`INVALID_CREDENTIALS`, `LOGIN_LOCKED`, `AUTH_UNAVAILABLE`) đến dưới dạng error message;
 * mã lạ rơi về câu chung để mã thô không bao giờ lọt ra UI.
 */
const MESSAGES_BY_CODE: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng',
  // Backend khóa đăng nhập 10 phút (LOGIN_LOCK_SECONDS)
  LOGIN_LOCKED: 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút',
  AUTH_UNAVAILABLE: 'Hệ thống đang bận. Vui lòng thử lại sau',
  EMAIL_EXISTS: 'Email này đã được đăng ký. Vui lòng đăng nhập',
  // Do app tự báo khi kiểm tra đơn trước lúc xóa tài khoản, không phải mã của backend
  PENDING_ORDER:
    'Bạn còn đơn chờ thanh toán. Hãy thanh toán hoặc hủy đơn trước khi xóa tài khoản',
  // Backend chưa điền khóa Cloudinary
  UPLOAD_NOT_CONFIGURED: 'Chưa thể đổi ảnh lúc này. Vui lòng thử lại sau',
};

const FALLBACK_MESSAGES = {
  login: 'Không thể đăng nhập. Vui lòng thử lại',
  register: 'Không thể đăng ký. Email có thể đã được sử dụng',
  updateProfile: 'Không thể cập nhật hồ sơ. Vui lòng thử lại',
  updateAvatar: 'Không thể lưu ảnh. Vui lòng thử lại',
  deleteAccount: 'Không thể xóa tài khoản. Vui lòng thử lại',
};

/** Trả về lỗi dành cho người dùng; lỗi mạng giữ câu riêng về kết nối. */
export function toAuthError(
  error: unknown,
  action: keyof typeof FALLBACK_MESSAGES = 'login',
): Error {
  // Mã backend đã biết -> câu tương ứng
  const message = error instanceof Error ? error.message : '';
  const known = MESSAGES_BY_CODE[message];
  if (known) {
    return new Error(known);
  }
  // Lỗi mạng -> báo mất kết nối
  if (error instanceof Error && error.name === 'NetworkError') {
    return new Error('Không có kết nối mạng. Vui lòng kiểm tra lại');
  }
  // Còn lại -> câu chung theo hành động
  return new Error(FALLBACK_MESSAGES[action]);
}
