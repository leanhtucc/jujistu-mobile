// Map mã lỗi backend (nhận qua error.message) sang câu báo lỗi tiếng Việt
const MESSAGES_BY_CODE: Record<string, string> = {
  CART_FULL: 'Giỏ hàng đã đầy (tối đa 50 món)',
  CART_EMPTY: 'Giỏ hàng trống',
  VARIANT_NOT_FOUND: 'Sản phẩm không còn tồn tại',
  VARIANT_NOT_FOR_SALE: 'Sản phẩm đang ngừng bán. Hãy bỏ khỏi giỏ để tiếp tục',
  OUT_OF_STOCK: 'Không đủ hàng trong kho',
  PRODUCT_NOT_FOUND: 'Sản phẩm không còn được bán',
  ORDER_NOT_FOUND: 'Không tìm thấy đơn hàng',
  ORDER_STATUS_INVALID: 'Đơn đã đổi trạng thái. Vui lòng tải lại đơn',
  ORDER_PAYMENT_EXPIRED: 'Đơn đã quá hạn thanh toán. Vui lòng đặt lại',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại',
};

/**
 * Đổi lỗi commerce thành Error có câu báo lỗi cho người dùng.
 * Mã lạ rơi về câu chung để mã thô không lọt ra UI; lỗi mạng có câu riêng.
 */
export function toShopError(error: unknown): Error {
  // Mã lỗi đã biết -> câu tiếng Việt tương ứng
  const known = MESSAGES_BY_CODE[error instanceof Error ? error.message : ''];
  if (known) {
    return new Error(known);
  }
  // Lỗi mạng giữ câu riêng về kết nối
  if (error instanceof Error && error.name === 'NetworkError') {
    return new Error('Không có kết nối mạng. Vui lòng kiểm tra lại');
  }
  return new Error('Có lỗi xảy ra. Vui lòng thử lại');
}
