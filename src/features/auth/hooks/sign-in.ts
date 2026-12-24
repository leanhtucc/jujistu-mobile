/**
 * Chuỗi đăng nhập dùng chung cho useLogin và useRegister.
 * Luồng: loginApi (token) -> tokenManager.saveTokens -> GET /me -> seed cache currentUser.
 * Gọi /me cần token đã lưu nên phải lưu token trước; /me lỗi thì xoá token lại để không giữ phiên dở dang.
 */
import { tokenManager } from '@jujistu/shared/services/api';
import type { QueryClient } from '@tanstack/react-query';

import { getCurrentUserApi, loginApi } from '../services/auth-service';
import type { IAuthSession, ILoginCredentials } from '../types/auth.types';
import { authQueryKeys } from './auth-query-keys';

/** Đăng nhập email + mật khẩu, trả về phiên đầy đủ; lưu token và seed cache currentUser. */
export async function signIn(
  credentials: ILoginCredentials,
  queryClient: QueryClient,
): Promise<IAuthSession> {
  // Đăng nhập lấy token rồi lưu ngay để request /me có Authorization
  const tokens = await loginApi(credentials);

  // Lưu token vào storage để request /me có Authorization
  await tokenManager.saveTokens(tokens);
  try {
    // Lấy hồ sơ và seed cache để app shell nhận ra đã đăng nhập
    const user = await getCurrentUserApi();
    queryClient.setQueryData(authQueryKeys.currentUser(), user);

    // hàm setQueryData chỉ cất user vào cache , không mạng

    return { user, ...tokens };
  } catch (error) {
    // /me lỗi: xoá token vừa lưu rồi ném lỗi lên
    await tokenManager.clearTokens();
    throw error;
  }
}
