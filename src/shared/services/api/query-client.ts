import { QueryClient } from '@tanstack/react-query';

/**
 * Tạo QueryClient với mặc định phù hợp React Native, khác mặc định của web:
 * - `refetchOnWindowFocus` tắt vì React Native không có khái niệm focus tab trình duyệt;
 *   cần refetch theo AppState thì thêm qua `focusManager`.
 * - `staleTime` 5 phút để giảm refetch thừa trên mạng di động chậm.
 * - `retry` tối đa 2 lần cho query và tắt cho mutation để tránh lặp side effect.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // 5 phút
        retry: 2,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
