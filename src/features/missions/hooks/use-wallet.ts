/**
 * Hook ví của feature nhiệm vụ: số dư Xu hiển thị ở Home và Nhiệm vụ.
 * Luồng: MainNavigator / useMissions -> useWallet (file này) -> mission-service.getWalletApi.
 */
import { useQuery } from '@tanstack/react-query';

import { formatCoins } from '../data/mission-selectors';
import { getWalletApi } from '../services/mission-service';

/** Mọi query nhiệm vụ nằm dưới key này nên một lần invalidate làm mới được tất cả. */
export const missionKeys = {
  all: ['missions'] as const,
  list: (period: 'DAILY' | 'WEEKLY') => ['missions', 'list', period] as const,
  wallet: ['missions', 'wallet'] as const,
  streak: ['missions', 'streak'] as const,
};

export interface IUseWalletResult {
  readonly coins: number;
  readonly coinsLabel: string;
}

/** Số dư Xu của người dùng đã đăng nhập; bằng 0 khi chưa đăng nhập hoặc đang tải. */
export function useWallet(enabled = true): IUseWalletResult {
  const query = useQuery({
    queryKey: missionKeys.wallet,
    queryFn: ({ signal }) => getWalletApi(signal),
    enabled,
  });
  const coins = enabled ? query.data?.balance ?? 0 : 0;
  return { coins, coinsLabel: formatCoins(coins) };
}
