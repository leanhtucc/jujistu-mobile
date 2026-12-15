import { createLogger } from '@jujistu/shared/logger/logger';
import * as Keychain from 'react-native-keychain';

/**
 * Lớp lưu trữ token: code nghiệp vụ và feature chỉ làm việc qua `tokenManager` và interface `ITokenStorage`.
 * Token được lưu an toàn bằng react-native-keychain (Keychain trên iOS, Keystore trên Android).
 * Quan trọng: feature không được import react-native-keychain trực tiếp.
 */

const log = createLogger('KeychainStorage');
const KEYCHAIN_SERVICE = 'com.jujistu.auth';

export interface ITokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface ITokenStorage {
  getTokens(): Promise<ITokenPair | null>;
  saveTokens(tokens: ITokenPair): Promise<void>;
  clearTokens(): Promise<void>;
}

/** Lưu cặp token trong Keychain/Keystore dưới dạng JSON ở một mục duy nhất. */
export class KeychainTokenStorage implements ITokenStorage {
  async getTokens(): Promise<ITokenPair | null> {
    // Đọc và parse mục đã lưu; thiếu, thiếu trường hoặc lỗi đọc đều coi như chưa có token (null)
    try {
      const credentials = await Keychain.getGenericPassword({
        service: KEYCHAIN_SERVICE,
      });

      if (!credentials || typeof credentials === 'boolean') {
        return null;
      }

      const parsed = JSON.parse(credentials.password) as ITokenPair;
      if (parsed.accessToken && parsed.refreshToken) {
        return parsed;
      }
      return null;
    } catch (error) {
      log.error('Failed to retrieve tokens from Keychain', error);
      return null;
    }
  }

  async saveTokens(tokens: ITokenPair): Promise<void> {
    // Ghi đè mục cũ; lỗi ghi được log rồi ném lại để nơi gọi biết phiên không được lưu
    try {
      await Keychain.setGenericPassword('auth_tokens', JSON.stringify(tokens), {
        service: KEYCHAIN_SERVICE,
      });
    } catch (error) {
      log.error('Failed to save tokens to Keychain', error);
      throw error;
    }
  }

  async clearTokens(): Promise<void> {
    // Lỗi xoá chỉ log, không ném, để đăng xuất không bị chặn
    try {
      await Keychain.resetGenericPassword({ service: KEYCHAIN_SERVICE });
    } catch (error) {
      log.error('Failed to clear tokens from Keychain', error);
    }
  }
}

/** Lưu token trong bộ nhớ, mất khi tắt app; dùng cho test. */
export class InMemoryTokenStorage implements ITokenStorage {
  private tokens: ITokenPair | null = null;

  async getTokens(): Promise<ITokenPair | null> {
    return this.tokens;
  }

  async saveTokens(tokens: ITokenPair): Promise<void> {
    this.tokens = tokens;
  }

  async clearTokens(): Promise<void> {
    this.tokens = null;
  }
}

let storage: ITokenStorage = new KeychainTokenStorage();

/** Đổi backend lưu token. Mặc định là keychain; test truyền bản in-memory. */
export function setTokenStorage(impl: ITokenStorage): void {
  storage = impl;
}

/** Cổng truy cập token duy nhất cho app: đọc/lưu/xoá cặp token qua storage đang dùng. */
export const tokenManager = {
  getTokens: (): Promise<ITokenPair | null> => storage.getTokens(),
  saveTokens: (tokens: ITokenPair): Promise<void> => storage.saveTokens(tokens),
  clearTokens: (): Promise<void> => storage.clearTokens(),

  async getAccessToken(): Promise<string | null> {
    const tokens = await storage.getTokens();
    return tokens?.accessToken ?? null;
  },

  async getRefreshToken(): Promise<string | null> {
    const tokens = await storage.getTokens();
    return tokens?.refreshToken ?? null;
  },
};
