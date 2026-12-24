import type {
  IRedemption,
  IReward,
  IRewardRowModel,
  TRewardStatus,
} from '../types/reward.types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Nhãn hạn đổi, làm tròn xuống để không hứa dư ngày. */
export function formatExpiry(expiresAt: string, now: number): string {
  const left = Date.parse(expiresAt) - now;
  if (left <= 0) {
    return 'Đã hết hạn';
  }
  const days = Math.floor(left / DAY_MS);
  return days < 1 ? 'Còn dưới 1 ngày' : `Hết hạn sau ${days} ngày`;
}

/** Ghép quà với số dư và lịch sử đổi để biết món nào đổi được. Server vẫn kiểm lại khi đổi. */
export function buildRewardRows(
  rewards: readonly IReward[],
  redemptions: readonly IRedemption[],
  coins: number,
  now: number,
): readonly IRewardRowModel[] {
  const redeemedIds = new Set(redemptions.map(item => item.rewardId));
  return rewards.map(reward => {
    let status: TRewardStatus = 'available';
    if (redeemedIds.has(reward.id)) {
      status = 'redeemed';
    } else if (Date.parse(reward.expiresAt) <= now) {
      status = 'expired';
    } else if (reward.stock <= 0) {
      status = 'soldOut';
    } else if (coins < reward.price) {
      status = 'notEnoughCoins';
    }
    return {
      ...reward,
      status,
      missingCoins: Math.max(0, reward.price - coins),
      expiryLabel: formatExpiry(reward.expiresAt, now),
    };
  });
}
