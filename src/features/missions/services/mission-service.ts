/**
 * Service của feature nhiệm vụ: identity `/me/missions`, `/me/wallet`, `/me/streak`.
 * Luồng: useMissions / useWallet -> file này -> apiRequest. Đổi format snake_case của API
 * sang model của app và từ chối payload sai định dạng. Không xử lý state UI ở đây.
 */
import { apiRequest, MISSION_API_PATHS } from '@jujistu/shared/services/api';

import type {
  TMissionAction,
  IMissionList,
  IRemoteMission,
  IStreakInfo,
  IWalletInfo,
} from '../types/mission.types';

type TWire = Record<string, unknown>;

// Các helper đọc payload, dùng chung với reward-service: ném lỗi kèm tên đối tượng (`what`) khi sai kiểu

/** Trả payload dạng object; mảng, null hoặc kiểu khác thì ném lỗi. */
export function obj(value: unknown, what: string): TWire {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Malformed ${what}: expected an object.`);
  }
  return value as TWire;
}

/** Đọc trường số; thiếu hoặc sai kiểu thì ném lỗi. */
export function num(data: TWire, key: string, what: string): number {
  const value = data[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Malformed ${what}: ${key} must be a number.`);
  }
  return value;
}

/** Đọc trường chuỗi; thiếu hoặc sai kiểu thì ném lỗi. */
export function str(data: TWire, key: string, what: string): string {
  const value = data[key];
  if (typeof value !== 'string') {
    throw new Error(`Malformed ${what}: ${key} must be a string.`);
  }
  return value;
}

const STATUSES = ['IN_PROGRESS', 'CLAIMABLE', 'CLAIMED'] as const;

/** Kiểm tra và đổi một nhiệm vụ từ API; status lạ được coi là `IN_PROGRESS`. */
function parseMission(value: unknown): IRemoteMission {
  const data = obj(value, 'mission');
  const status = str(data, 'status', 'mission');
  return {
    code: str(data, 'code', 'mission'),
    title: str(data, 'title', 'mission'),
    reward: num(data, 'reward', 'mission'),
    target: num(data, 'target', 'mission'),
    action: str(data, 'action', 'mission') as TMissionAction,
    systemTracked: data.tracking === 'SYSTEM',
    progress: num(data, 'progress', 'mission'),
    status: (STATUSES as readonly string[]).includes(status)
      ? (status as IRemoteMission['status'])
      : 'IN_PROGRESS',
  };
}

/** Kiểm tra và đổi một response `GET /me/missions`. */
export function parseMissionList(value: unknown): IMissionList {
  const data = obj(value, 'mission list');
  if (!Array.isArray(data.items)) {
    throw new Error('Malformed mission list: items must be a list.');
  }
  return {
    resetsAt: str(data, 'resets_at', 'mission list'),
    done: num(data, 'done', 'mission list'),
    total: num(data, 'total', 'mission list'),
    // Tổng kết tuần chỉ có ở server mới; thiếu thì bỏ qua
    ...(typeof data.week_done === 'number' &&
    typeof data.week_total === 'number'
      ? { weekDone: data.week_done, weekTotal: data.week_total }
      : {}),
    items: data.items.map(parseMission),
  };
}

/** Kiểm tra và đổi `GET /me/streak`; phần thưởng không phải số sẽ bị loại. */
export function parseStreak(value: unknown): IStreakInfo {
  const data = obj(value, 'streak');
  const rewards = Array.isArray(data.rewards)
    ? data.rewards.filter((r): r is number => typeof r === 'number')
    : [];
  return {
    day: num(data, 'day', 'streak'),
    claimedToday: data.claimed_today === true,
    rewards,
  };
}

/** Nhiệm vụ của một kỳ kèm tiến độ của người dùng; lần gọi đầu tiên trong ngày được tính là đăng nhập. */
export async function listMissionsApi(
  period: 'DAILY' | 'WEEKLY',
  signal?: AbortSignal,
): Promise<IMissionList> {
  return parseMissionList(
    await apiRequest<unknown>(
      `${MISSION_API_PATHS.missions}?period=${period}`,
      {
        method: 'GET',
        signal,
      },
    ),
  );
}

/** Ghi nhận một bước của nhiệm vụ do app theo dõi; server bỏ qua `ref` đã đếm rồi. */
export async function reportProgressApi(
  code: string,
  ref: string,
): Promise<void> {
  await apiRequest<unknown>(MISSION_API_PATHS.progress(code), {
    method: 'POST',
    body: { ref },
  });
}

/** Nhận thưởng nhiệm vụ đã hoàn thành, trả về số Xu được cộng; lỗi 409 khi chưa nhận được. */
export async function claimMissionApi(code: string): Promise<number> {
  const data = obj(
    await apiRequest<unknown>(MISSION_API_PATHS.claim(code), {
      method: 'POST',
    }),
    'claim',
  );
  return num(data, 'reward', 'claim');
}

/** Số dư Xu: tổng sổ cái của người dùng (cộng khi nhận thưởng, trừ khi đổi quà). */
export async function getWalletApi(signal?: AbortSignal): Promise<IWalletInfo> {
  const data = obj(
    await apiRequest<unknown>(MISSION_API_PATHS.wallet, {
      method: 'GET',
      signal,
    }),
    'wallet',
  );
  return { balance: num(data, 'balance', 'wallet') };
}

/** Trạng thái chuỗi đăng nhập 7 ngày. */
export async function getStreakApi(signal?: AbortSignal): Promise<IStreakInfo> {
  return parseStreak(
    await apiRequest<unknown>(MISSION_API_PATHS.streak, {
      method: 'GET',
      signal,
    }),
  );
}

/** Nhận thưởng chuỗi đăng nhập hôm nay; lỗi 409 khi hôm nay đã nhận. */
export async function claimStreakApi(): Promise<number> {
  const data = obj(
    await apiRequest<unknown>(MISSION_API_PATHS.streakClaim, {
      method: 'POST',
    }),
    'streak claim',
  );
  return num(data, 'reward', 'streak claim');
}
