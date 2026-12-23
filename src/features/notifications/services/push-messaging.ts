/**
 * Cầu nối thông báo đẩy cho nền tảng chưa hỗ trợ (iOS chưa có app Firebase, ADR-0024).
 * Metro tự chọn `push-messaging.android.ts` trên Android; hai file phải export giống nhau.
 */
export type TPushData = Readonly<Record<string, unknown>>;

export interface IPushListeners {
  /** Tin tới lúc app đang mở; hệ điều hành không tự hiện thông báo trong trường hợp này. */
  readonly onReceived: () => void;
  /** Người dùng bấm vào thông báo, kể cả khi thao tác đó khởi động app. */
  readonly onOpened: (data: TPushData) => void;
}

/** Máy này có nhận được thông báo đẩy hay không. */
export function isPushSupported(): boolean {
  return false;
}

/** Quyền hiện thông báo đã được cấp chưa; không hỏi người dùng. */
export async function hasPushPermission(): Promise<boolean> {
  return false;
}

/** Xin quyền hiện thông báo; trả về true khi được cấp. */
export async function requestPushPermission(): Promise<boolean> {
  return false;
}

/** Đăng ký nhận thông báo của một giải. */
export async function subscribeToEvent(_eventId: string): Promise<void> {}

/** Huỷ nhận thông báo của một giải. */
export async function unsubscribeFromEvent(_eventId: string): Promise<void> {}

/** Nghe thông báo đẩy; trả về hàm huỷ. */
export function listenToPush(_listeners: IPushListeners): () => void {
  return () => undefined;
}
