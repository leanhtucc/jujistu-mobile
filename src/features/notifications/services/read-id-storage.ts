/**
 * Lưu id các thông báo đã đọc trên máy (ADR-0023); server không giữ trạng thái đọc.
 * Chỉ chứa id thông báo công khai, không chứa dữ liệu cá nhân hay token.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'notifications.readIds';

/** Id đã đọc, mới nhất trước; chưa lưu, đọc lỗi hoặc dữ liệu hỏng thì trả về rỗng. */
export async function loadReadIds(): Promise<readonly string[]> {
  try {
    const value: unknown = JSON.parse(
      (await AsyncStorage.getItem(STORAGE_KEY)) ?? '[]',
    );
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

/** Ghi đè danh sách id đã đọc; lỗi ghi bị bỏ qua vì chỉ làm chấm đỏ hiện lại ở lần mở sau. */
export async function saveReadIds(ids: readonly string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Không báo người dùng: trạng thái trong bộ nhớ vẫn đúng cho tới khi tắt app
  }
}
