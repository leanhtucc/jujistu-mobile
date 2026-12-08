/**
 * Maps commerce failures to Vietnamese copy; backend codes arrive as the error message.
 * Unknown codes fall back to a generic line so raw codes never reach the UI.
 */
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

/** Returns a user-facing error; network failures keep a connection-specific line. */
export function toShopError(error: unknown): Error {
  const known = MESSAGES_BY_CODE[error instanceof Error ? error.message : ''];
  if (known) {
    return new Error(known);
  }
  if (error instanceof Error && error.name === 'NetworkError') {
    return new Error('Không có kết nối mạng. Vui lòng kiểm tra lại');
  }
  return new Error('Có lỗi xảy ra. Vui lòng thử lại');
}
