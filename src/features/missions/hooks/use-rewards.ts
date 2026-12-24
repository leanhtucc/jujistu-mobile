/**
 * Hook đổi quà và lịch sử đổi quà.
 * Luồng: RewardsScreen / RedemptionsScreen -> file này -> reward-service. Query key nằm dưới
 * `missionKeys.all` nên nhận thưởng nhiệm vụ hay đổi quà đều làm mới số dư và danh sách quà.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { buildRewardRows } from '../data/reward-selectors';
import {
  listRedemptionsApi,
  listRewardsApi,
  redeemRewardApi,
} from '../services/reward-service';
import type { IRedemption, IRewardRowModel } from '../types/reward.types';
import { missionKeys, useWallet } from './use-wallet';

const rewardKeys = {
  list: [...missionKeys.all, 'rewards'] as const,
  // Kèm userId: đăng xuất không xóa cache này, thiếu id thì tài khoản sau thấy mã nhận quà của tài khoản trước
  redemptions: (userId: string) =>
    [...missionKeys.all, 'redemptions', userId] as const,
};

// Mã lỗi backend (nhận qua error.message) sang câu báo cho người dùng
const MESSAGES_BY_CODE: Record<string, string> = {
  NOT_ENOUGH_COINS: 'Bạn chưa đủ Xu để đổi món này',
  REWARD_OUT_OF_STOCK: 'Món này vừa hết. Bạn không bị trừ Xu',
  REWARD_EXPIRED: 'Món này đã hết hạn đổi',
  REWARD_NOT_FOUND: 'Món này không còn được đổi',
};

/** Câu báo lỗi khi đổi quà; mã lạ rơi về câu chung để mã thô không lọt ra màn hình. */
export function toRedeemMessage(error: unknown): string {
  const known = MESSAGES_BY_CODE[error instanceof Error ? error.message : ''];
  // Mất mạng thì không biết server đã trừ Xu chưa; đổi lại an toàn vì server trả đúng mã cũ
  return known ?? 'Chưa đổi được quà. Thử lại sau, bạn không bị trừ Xu hai lần';
}

export interface IUseRedemptionsResult {
  readonly redemptions: readonly IRedemption[];
  readonly isLoading: boolean;
  readonly isLoadingError: boolean;
  readonly isRefreshing: boolean;
  readonly refresh: () => void;
}

/** Lịch sử đổi quà của tài khoản `userId`, mới nhất trước. */
export function useRedemptions(userId: string): IUseRedemptionsResult {
  const query = useQuery({
    queryKey: rewardKeys.redemptions(userId),
    queryFn: ({ signal }) => listRedemptionsApi(signal),
  });
  return {
    redemptions: query.data ?? [],
    isLoading: query.isLoading,
    isLoadingError: query.isLoadingError,
    isRefreshing: query.isRefetching,
    refresh: () => {
      query.refetch();
    },
  };
}

export interface IUseRewardsOptions {
  readonly userId: string;
  readonly onRedeemed: () => void;
  readonly onError: (message: string) => void;
}

export interface IUseRewardsResult {
  readonly coins: number;
  readonly coinsLabel: string;
  readonly rewards: readonly IRewardRowModel[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly isRefreshing: boolean;
  readonly refresh: () => void;
  /** Món đang được đổi; null khi không có. */
  readonly redeemingId: number | null;
  readonly redeem: (id: number) => void;
}

/** Danh sách quà kèm trạng thái theo số dư và lịch sử, cùng thao tác đổi quà. */
export function useRewards({
  userId,
  onRedeemed,
  onError,
}: IUseRewardsOptions): IUseRewardsResult {
  const queryClient = useQueryClient();
  const wallet = useWallet();
  const list = useQuery({
    queryKey: rewardKeys.list,
    queryFn: ({ signal }) => listRewardsApi(signal),
  });
  const history = useRedemptions(userId);
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: missionKeys.all });
  };

  const redeem = useMutation({
    mutationFn: redeemRewardApi,
    onSuccess: ({ redemption, balance }) => {
      // Ghi thẳng vào cache để màn lịch sử hiện mã ngay, không chờ tải lại
      queryClient.setQueryData(missionKeys.wallet, { balance });
      queryClient.setQueryData<readonly IRedemption[]>(
        rewardKeys.redemptions(userId),
        (old = []) => [
          redemption,
          ...old.filter(item => item.code !== redemption.code),
        ],
      );
      onRedeemed();
    },
    onError: error => onError(toRedeemMessage(error)),
    onSettled: refresh,
  });

  return {
    coins: wallet.coins,
    coinsLabel: wallet.coinsLabel,
    rewards: buildRewardRows(
      list.data ?? [],
      history.redemptions,
      wallet.coins,
      Date.now(),
    ),
    isLoading: list.isLoading || history.isLoading,
    // Chỉ tính là lỗi khi chưa có dữ liệu; làm mới lỗi thì vẫn giữ danh sách cũ
    isError: list.isLoadingError || history.isLoadingError,
    isRefreshing: list.isRefetching,
    refresh,
    redeemingId: redeem.isPending ? redeem.variables : null,
    redeem: id => {
      if (!redeem.isPending) {
        redeem.mutate(id);
      }
    },
  };
}
