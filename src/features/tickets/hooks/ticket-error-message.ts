// Map mã lỗi backend (nhận qua error.message) sang câu báo lỗi tiếng Việt
const MESSAGES_BY_CODE: Record<string, string> = {
  SEAT_TAKEN: 'Ghế vừa có người giữ. Vui lòng chọn ghế khác',
  TICKET_SOLD_OUT: 'Khu này không còn đủ chỗ',
  TICKET_NOT_ON_SALE: 'Buổi này đã ngừng bán vé',
  TICKET_ORDER_PENDING:
    'Bạn còn một đơn vé chờ thanh toán. Hãy trả tiền hoặc hủy đơn đó trước',
  TICKET_SELECTION_INVALID: 'Lựa chọn chỗ không hợp lệ. Vui lòng chọn lại',
  TICKET_ZONE_NOT_FOUND: 'Khu này không còn bán vé',
  ORDER_NOT_FOUND: 'Không tìm thấy đơn vé',
  ORDER_STATUS_INVALID: 'Đơn vé đã đổi trạng thái',
  ORDER_PAYMENT_EXPIRED: 'Đơn vé đã quá hạn thanh toán. Vui lòng đặt lại',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại',
};

/** Fan đang có một đơn vé chờ thanh toán nên chưa đặt thêm được. */
export function isPendingOrderError(error: unknown): boolean {
  return error instanceof Error && error.message === 'TICKET_ORDER_PENDING';
}

/** Câu báo lỗi cho người dùng; mã lạ rơi về câu chung để mã thô không lọt ra UI. */
export function ticketErrorMessage(error: unknown): string {
  const known = MESSAGES_BY_CODE[error instanceof Error ? error.message : ''];
  if (known) {
    return known;
  }
  if (error instanceof Error && error.name === 'NetworkError') {
    return 'Không có kết nối mạng. Vui lòng kiểm tra lại';
  }
  return 'Có lỗi xảy ra. Vui lòng thử lại';
}
