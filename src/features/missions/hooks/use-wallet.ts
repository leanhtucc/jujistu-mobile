/**
 * Missions feature, wallet hook. The coin balance shown on Home and Missions.
 * Flow: MainNavigator / useMissions -> useWallet (this file) -> mission-service.getWallet.
 */
import { useQuery } from '@tanstack/react-query';

import { formatCoins } from '../data/mission-selectors';
import { getWallet } from '../services/mission-service';

/** Every missions query lives under this key, so one invalidate refreshes them all. */
export const missionKeys = {
  all: ['missions'] as const,
  list: (period: 'DAILY' | 'WEEKLY') => ['missions', 'list', period] as const,
  wallet: ['missions', 'wallet'] as const,
  streak: ['missions', 'streak'] as const,
};

export interface UseWalletResult {
  readonly coins: number;
  readonly coinsLabel: string;
}

/** Coin balance of the signed-in fan; 0 while signed out or loading. */
export function useWallet(enabled = true): UseWalletResult {
  const query = useQuery({
    queryKey: missionKeys.wallet,
    queryFn: ({ signal }) => getWallet(signal),
    enabled,
  });
  const coins = enabled ? query.data?.balance ?? 0 : 0;
  return { coins, coinsLabel: formatCoins(coins) };
}
