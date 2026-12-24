/**
 * Lưu các danh sách id của thông báo trên máy (ADR-0023, ADR-0026); server không giữ các trạng thái này.
 * Chỉ chứa id thông báo và id giải công khai, không chứa token.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Danh sách riêng của từng tài khoản: tin đã đọc, tin đã xoá, giải đang theo dõi. */
export type TAccountIdList = 'readIds' | 'hiddenIds' | 'followedEventIds';

const accountKey = (list: TAccountIdList, userId: string) =>
  `notifications.${list}.${userId}`;

/** Đọc một danh sách id; chưa lưu, đọc lỗi hoặc dữ liệu hỏng thì trả về rỗng. */
export async function loadIds(key: string): Promise<readonly string[]> {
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

/** Ghi đè một danh sách id. Lỗi ghi bị bỏ qua: trạng thái trong bộ nhớ vẫn đúng cho tới khi tắt app. */
export async function saveIds(
  key: string,
  ids: readonly string[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Không báo người dùng: cùng lắm trạng thái cũ hiện lại ở lần mở sau
  }
}

/** Đọc danh sách của một tài khoản. */
export const loadAccountIds = (list: TAccountIdList, userId: string) =>
  loadIds(accountKey(list, userId));

/** Ghi đè danh sách của một tài khoản. */
export const saveAccountIds = (
  list: TAccountIdList,
  userId: string,
  ids: readonly string[],
) => saveIds(accountKey(list, userId), ids);
