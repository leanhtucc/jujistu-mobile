/**
 * Hook của feature nhiệm vụ.
 * Luồng: MissionScreen -> useMissions (file này) -> mission-service -> identity /me/missions.
 * Giữ tab, thao tác nhận thưởng, nhận chuỗi đăng nhập, đếm ngược làm mới, toast và hiệu ứng
 * lắc. Tiến độ, phần thưởng và số dư do server quyết định; mỗi thay đổi đều refetch các query nhiệm vụ.
 */
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  MISSION_OPENABLE_ACTIONS,
  MISSION_TABS,
} from '../data/mission-content';
import {
  buildMissionRows,
  buildStreak,
  formatCoins,
  formatCountdown,
  fromRemoteMission,
  localDayKey,
} from '../data/mission-selectors';
import {
  claimMissionApi,
  claimStreakApi,
  getStreakApi,
  listMissionsApi,
  reportProgressApi,
} from '../services/mission-service';
import type {
  TMissionAction,
  IMissionRowModel,
  TMissionTab,
  IMissionToast,
  IStreakDay,
} from '../types/mission.types';
import { missionKeys, useWallet } from './use-wallet';

const TOAST_MS = 2400;
const SHAKE_MS = 600;

export interface IUseMissionsOptions {
  /** Người dùng chưa đăng nhập chỉ thấy lời mời đăng nhập và không gọi API nào. */
  readonly signedIn?: boolean;
  /** Mở màn hình nơi thực hiện hành động của nhiệm vụ (video, vận động viên, cửa hàng). */
  readonly onOpenAction?: (action: TMissionAction) => void;
}

export interface IUseMissionsResult {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
  readonly coins: number;
  readonly coinsLabel: string;
  readonly tabs: typeof MISSION_TABS;
  readonly activeTab: TMissionTab;
  readonly selectTab: (tab: TMissionTab) => void;
  readonly missions: readonly IMissionRowModel[];
  readonly onPressMission: (missionId: string) => void;
  readonly streak: readonly IStreakDay[];
  readonly streakLabel: string;
  /** True khi đã nhận thưởng chuỗi đăng nhập hôm nay. */
  readonly streakClaimed: boolean;
  readonly claimStreak: () => void;
  readonly weekDone: number;
  readonly weekTotal: number;
  readonly weekFraction: number;
  readonly refreshLabel: string;
  readonly toast: IMissionToast | null;
  readonly shakingId: string | null;
}

/**
 * Hook màn nhiệm vụ: `todo` -> mở nội dung (hoặc tính một bước nếu chưa có màn) ->
 * `claimable` -> nhận thưởng -> `claimed`; nhiệm vụ server tự ghi nhận hiện là `pending`.
 */
export function useMissions({
  signedIn = true,
  onOpenAction,
}: IUseMissionsOptions = {}): IUseMissionsResult {
  const queryClient = useQueryClient();
  const wallet = useWallet(signedIn);

  // Ba query song song: nhiệm vụ ngày, nhiệm vụ tuần và chuỗi đăng nhập (chỉ chạy khi đã đăng nhập)
  const [daily, weekly, streakQuery] = useQueries({
    queries: [
      {
        queryKey: missionKeys.list('DAILY'),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          listMissionsApi('DAILY', signal),
        enabled: signedIn,
      },
      {
        queryKey: missionKeys.list('WEEKLY'),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          listMissionsApi('WEEKLY', signal),
        enabled: signedIn,
      },
      {
        queryKey: missionKeys.streak,
        queryFn: ({ signal }: { signal: AbortSignal }) => getStreakApi(signal),
        enabled: signedIn,
      },
    ],
  });
  // State cục bộ: tab đang chọn, nhiệm vụ đang xử lý, mốc thời gian cho đếm ngược, toast và dòng đang lắc
  const [activeTab, setActiveTab] = useState<TMissionTab>('today');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<IMissionToast | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastKey = useRef(0);

  // Cập nhật `now` mỗi giây cho đồng hồ đếm ngược; dọn interval và timer khi unmount
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(interval);
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
      if (shakeTimer.current) {
        clearTimeout(shakeTimer.current);
      }
    };
  }, []);

  // Hiện toast rồi tự ẩn sau TOAST_MS; `key` tăng dần để toast trùng nội dung vẫn kích hoạt lại
  const showToast = useCallback((message: string) => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }
    toastKey.current += 1;
    setToast({ message, key: toastKey.current });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  // Đánh dấu dòng cần lắc trong SHAKE_MS
  const shake = useCallback((id: string) => {
    setShakingId(id);
    if (shakeTimer.current) {
      clearTimeout(shakeTimer.current);
    }
    shakeTimer.current = setTimeout(() => setShakingId(null), SHAKE_MS);
  }, []);

  // Invalidate mọi query nhiệm vụ để refetch tiến độ, số dư và chuỗi đăng nhập
  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: missionKeys.all }),
    [queryClient],
  );

  // Ba mutation: nhận thưởng nhiệm vụ, ghi nhận một bước tiến độ, nhận thưởng chuỗi đăng nhập.
  // Mỗi mutation đều refetch khi kết thúc để số liệu khớp server.
  const claim = useMutation({
    mutationFn: (code: string) => claimMissionApi(code),
    onMutate: code => setBusyId(code),
    onSuccess: (reward, code) => {
      shake(code);
      showToast(`Đã nhận ${formatCoins(reward)} Xu`);
    },
    onError: () => showToast('Chưa nhận được Xu, thử lại sau'),
    onSettled: () => {
      setBusyId(null);
      refresh();
    },
  });
  const step = useMutation({
    mutationFn: (code: string) =>
      reportProgressApi(code, `app:${localDayKey(new Date())}`),
    onMutate: code => setBusyId(code),
    onError: () => showToast('Chưa ghi nhận được, thử lại sau'),
    onSettled: () => {
      setBusyId(null);
      refresh();
    },
  });
  const streakClaim = useMutation({
    mutationFn: claimStreakApi,
    onSuccess: reward => showToast(`Đã nhận ${formatCoins(reward)} Xu`),
    onError: () => showToast('Hôm nay bạn đã nhận thưởng đăng nhập'),
    onSettled: refresh,
  });

  // Danh sách nhiệm vụ của tab đang chọn
  const active = activeTab === 'today' ? daily.data : weekly.data;
  const remote = useMemo(() => active?.items ?? [], [active]);

  const onPressMission = useCallback(
    (missionId: string) => {
      const mission = remote.find(item => item.code === missionId);
      if (!mission || busyId) {
        return;
      }
      if (mission.status === 'CLAIMABLE') {
        claim.mutate(mission.code);
        return;
      }
      // Nhiệm vụ do server ghi nhận (đăng nhập, mua hàng) tự chuyển sang claimable, không bấm được
      if (mission.status !== 'IN_PROGRESS' || mission.systemTracked) {
        return;
      }
      if (onOpenAction && MISSION_OPENABLE_ACTIONS.includes(mission.action)) {
        onOpenAction(mission.action);
        return;
      }
      // Action chưa có màn hình (luật, live): chính lần bấm được tính là một bước
      step.mutate(mission.code);
    },
    [busyId, claim, onOpenAction, remote, step],
  );

  // Dựng các dòng hiển thị, đánh dấu `busy` cho nhiệm vụ đang xử lý
  const states = remote.map(fromRemoteMission);
  const progress = Object.fromEntries(
    states.map(({ definition, progress: state }) => [
      definition.id,
      { ...state, busy: definition.id === busyId },
    ]),
  );
  const missions = buildMissionRows(
    states.map(state => state.definition),
    progress,
  );

  // Số liệu chuỗi đăng nhập, giờ làm mới và tổng kết tuần
  const streakInfo = streakQuery.data;
  const streakDays = streakInfo?.rewards.length ?? 7;
  const resetsAt = active ? Date.parse(active.resetsAt) : NaN;
  // Tổng kết tuần của server gồm mọi ngày trong tuần; server cũ thì dùng tạm danh sách nhiệm vụ tuần
  const weekSource =
    daily.data?.weekTotal !== undefined ? daily.data : weekly.data;
  const weekDone = weekSource?.weekDone ?? weekSource?.done ?? 0;
  const weekTotal = weekSource?.weekTotal ?? weekSource?.total ?? 0;
  const queries = [daily, weekly, streakQuery];

  return {
    isLoading: signedIn && queries.some(query => query.isLoading),
    isError: signedIn && queries.some(query => query.isError),
    retry: refresh,
    coins: wallet.coins,
    coinsLabel: wallet.coinsLabel,
    tabs: MISSION_TABS,
    activeTab,
    selectTab: setActiveTab,
    missions,
    onPressMission,
    streak: streakInfo
      ? buildStreak(streakInfo.day, streakInfo.claimedToday, streakInfo.rewards)
      : [],
    streakClaimed: streakInfo?.claimedToday ?? false,
    streakLabel: `${streakInfo?.day ?? 0} / ${streakDays} ngày`,
    claimStreak: () => {
      if (!streakInfo?.claimedToday && !streakClaim.isPending) {
        streakClaim.mutate();
      }
    },
    weekDone,
    weekTotal,
    weekFraction: weekTotal > 0 ? weekDone / weekTotal : 0,
    refreshLabel: formatCountdown(
      Number.isFinite(resetsAt) ? (resetsAt - now) / 1000 : 0,
    ),
    toast,
    shakingId,
  };
}
