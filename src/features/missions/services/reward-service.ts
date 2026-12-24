/**
 * Service đổi quà: identity `/public/rewards`, `/me/rewards/:id/redeem`, `/me/redemptions`.
 * Luồng: useRewards / useRedemptions -> file này -> apiRequest. Đổi snake_case của API sang
 * model của app và từ chối payload sai định dạng.
 */
import { apiRequest, REWARD_API_PATHS } from '@jujistu/shared/services/api';

import type {
  IRedeemResult,
  IRedemption,
  IReward,
} from '../types/reward.types';
import { num, obj, str } from './mission-service';

function list(value: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected a list.`);
  }
  return value;
}

/** Kiểm tra và đổi một món quà từ API. */
export function parseReward(value: unknown): IReward {
  const data = obj(value, 'reward');
  return {
    id: num(data, 'id', 'reward'),
    name: str(data, 'name', 'reward'),
    imageUrl: str(data, 'image_url', 'reward'),
    price: num(data, 'price', 'reward'),
    stock: num(data, 'stock', 'reward'),
    expiresAt: str(data, 'expires_at', 'reward'),
  };
}

/** Kiểm tra và đổi một lượt đổi quà từ API. */
export function parseRedemption(value: unknown): IRedemption {
  const data = obj(value, 'redemption');
  return {
    code: str(data, 'code', 'redemption'),
    rewardId: num(data, 'reward_id', 'redemption'),
    rewardName: str(data, 'reward_name', 'redemption'),
    imageUrl: str(data, 'image_url', 'redemption'),
    price: num(data, 'price', 'redemption'),
    createdAt: str(data, 'created_at', 'redemption'),
    deliveredAt:
      data.delivered_at === null
        ? null
        : str(data, 'delivered_at', 'redemption'),
  };
}

/** Danh sách quà đang mở. */
export async function listRewardsApi(
  signal?: AbortSignal,
): Promise<readonly IReward[]> {
  const data = await apiRequest<unknown>(REWARD_API_PATHS.rewards, {
    method: 'GET',
    signal,
  });
  return list(data, 'reward list').map(parseReward);
}

/** Lịch sử đổi quà của người dùng, mới nhất trước. */
export async function listRedemptionsApi(
  signal?: AbortSignal,
): Promise<readonly IRedemption[]> {
  const data = await apiRequest<unknown>(REWARD_API_PATHS.redemptions, {
    method: 'GET',
    signal,
  });
  return list(data, 'redemption list').map(parseRedemption);
}

/** Đổi một món quà. Gọi lại với món đã đổi thì server trả đúng mã cũ và không trừ thêm Xu. */
export async function redeemRewardApi(id: number): Promise<IRedeemResult> {
  const data = obj(
    await apiRequest<unknown>(REWARD_API_PATHS.redeem(id), { method: 'POST' }),
    'redeem',
  );
  return {
    redemption: parseRedemption(data.redemption),
    balance: num(data, 'balance', 'redeem'),
  };
}
