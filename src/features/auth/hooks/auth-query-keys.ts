import type { QueryClient } from '@tanstack/react-query';

import type { IUserProfile } from '../types/auth.types';

/**
 * Query key riêng của auth cho server state của người dùng hiện tại.
 * KHÔNG export từ `src/features/auth/index.ts`: key chỉ là chi tiết nội bộ của các hook auth.
 */
export const authQueryKeys = {
  all: ['auth'] as const,
  currentUser: () => [...authQueryKeys.all, 'currentUser'] as const,
};

/**
 * Xoá phiên khỏi cache khi đăng xuất, xoá tài khoản hoặc hết phiên.
 * - currentUser được set về null thay vì remove: query bị remove sẽ để các observer đang mount
 *   (và app shell) vẫn giữ user cũ.
 * - Mọi query khác bị remove, để người đăng nhập sau trên cùng máy không thấy Xu, giỏ hàng, đơn, vé,
 *   địa chỉ của người trước. Không lọc riêng dữ liệu cá nhân vì query mới dễ bị quên; dữ liệu công khai
 *   chỉ phải tải lại một lần.
 */
export function clearAuthCache(queryClient: QueryClient): void {
  queryClient.setQueryData<IUserProfile | null>(
    authQueryKeys.currentUser(),
    null,
  );
  queryClient.removeQueries({
    predicate: query => query.queryKey[0] !== authQueryKeys.all[0],
  });
}
