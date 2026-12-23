/**
 * Lưu id các thông báo đã đọc và đã xoá trên máy (ADR-0023); server không giữ hai trạng thái này.
 * Chỉ chứa id thông báo công khai, không chứa dữ liệu cá nhân hay token.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const READ_KEY = 'notifications.readIds';
const HIDDEN_KEY = 'notifications.hiddenIds';

/** Chưa lưu, đọc lỗi hoặc dữ liệu hỏng thì trả về rỗng. */
async function loadIds(key: string): Promise<readonly string[]> {
  try {
    const value: unknown = JSON.parse(
      (await AsyncStorage.getItem(key)) ?? '[]',
    );
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

/** Lỗi ghi bị bỏ qua: trạng thái trong bộ nhớ vẫn đúng cho tới khi tắt app. */
async function saveIds(key: string, ids: readonly string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Không báo người dùng: cùng lắm chấm đỏ hoặc tin đã xoá hiện lại ở lần mở sau
  }
}

/** Id đã đọc, mới nhất trước. */
export const loadReadIds = () => loadIds(READ_KEY);

/** Ghi đè danh sách id đã đọc. */
export const saveReadIds = (ids: readonly string[]) => saveIds(READ_KEY, ids);

/** Id người dùng đã xoá khỏi danh sách, mới nhất trước. */
export const loadHiddenIds = () => loadIds(HIDDEN_KEY);

/** Ghi đè danh sách id đã xoá. */
export const saveHiddenIds = (ids: readonly string[]) =>
  saveIds(HIDDEN_KEY, ids);
