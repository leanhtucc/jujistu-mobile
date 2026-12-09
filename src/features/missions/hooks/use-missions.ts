/**
 * Missions feature, hook layer.
 * Flow: MissionScreen -> useMissions (this file) -> mission-service -> identity /me/missions.
 * Owns the tab, claims, the streak claim, the reset countdown, toast and shake. The server
 * owns progress, rewards and the balance; every change refetches the missions queries.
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
  claimMission,
  claimStreak as claimStreakRequest,
  getStreak,
  listMissions,
  reportProgress,
} from '../services/mission-service';
import type {
  MissionAction,
  MissionRowModel,
  MissionTab,
  MissionToast,
  StreakDay,
} from '../types/mission.types';
import { missionKeys, useWallet } from './use-wallet';

const TOAST_MS = 2400;
const SHAKE_MS = 600;

export interface UseMissionsOptions {
  /** Signed-out fans see a sign-in prompt and nothing is requested. */
  readonly signedIn?: boolean;
  /** Opens the screen where a mission's action happens (videos, athletes, shop). */
  readonly onOpenAction?: (action: MissionAction) => void;
}

export interface UseMissionsResult {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
  readonly coins: number;
  readonly coinsLabel: string;
  readonly tabs: typeof MISSION_TABS;
  readonly activeTab: MissionTab;
  readonly selectTab: (tab: MissionTab) => void;
  readonly missions: readonly MissionRowModel[];
  readonly onPressMission: (missionId: string) => void;
  readonly streak: readonly StreakDay[];
  readonly streakLabel: string;
  /** True once today's streak reward has been claimed. */
  readonly streakClaimed: boolean;
  readonly claimStreak: () => void;
  readonly weekDone: number;
  readonly weekTotal: number;
  readonly weekFraction: number;
  readonly refreshLabel: string;
  readonly toast: MissionToast | null;
  readonly shakingId: string | null;
}

/**
 * Mission rows: `todo` -> open the content (or count one step for missions with no screen)
 * -> `claimable` -> claim -> `claimed`. Server-tracked missions show as `pending`.
 */
export function useMissions({
  signedIn = true,
  onOpenAction,
}: UseMissionsOptions = {}): UseMissionsResult {
  const queryClient = useQueryClient();
  const wallet = useWallet(signedIn);
  const [daily, weekly, streakQuery] = useQueries({
    queries: [
      {
        queryKey: missionKeys.list('DAILY'),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          listMissions('DAILY', signal),
        enabled: signedIn,
      },
      {
        queryKey: missionKeys.list('WEEKLY'),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          listMissions('WEEKLY', signal),
        enabled: signedIn,
      },
      {
        queryKey: missionKeys.streak,
        queryFn: ({ signal }: { signal: AbortSignal }) => getStreak(signal),
        enabled: signedIn,
      },
    ],
  });
  const [activeTab, setActiveTab] = useState<MissionTab>('today');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<MissionToast | null>(null);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastKey = useRef(0);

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

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }
    toastKey.current += 1;
    setToast({ message, key: toastKey.current });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const shake = useCallback((id: string) => {
    setShakingId(id);
    if (shakeTimer.current) {
      clearTimeout(shakeTimer.current);
    }
    shakeTimer.current = setTimeout(() => setShakingId(null), SHAKE_MS);
  }, []);

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: missionKeys.all }),
    [queryClient],
  );

  const claim = useMutation({
    mutationFn: (code: string) => claimMission(code),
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
      reportProgress(code, `app:${localDayKey(new Date())}`),
    onMutate: code => setBusyId(code),
    onError: () => showToast('Chưa ghi nhận được, thử lại sau'),
    onSettled: () => {
      setBusyId(null);
      refresh();
    },
  });
  const streakClaim = useMutation({
    mutationFn: claimStreakRequest,
    onSuccess: reward => showToast(`Đã nhận ${formatCoins(reward)} Xu`),
    onError: () => showToast('Hôm nay bạn đã nhận thưởng đăng nhập'),
    onSettled: refresh,
  });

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
      // Server-tracked missions (login, purchase) only become claimable on their own.
      if (mission.status !== 'IN_PROGRESS' || mission.systemTracked) {
        return;
      }
      if (onOpenAction && MISSION_OPENABLE_ACTIONS.includes(mission.action)) {
        onOpenAction(mission.action);
        return;
      }
      // No screen for this action yet (rules, live): the press itself is the step.
      step.mutate(mission.code);
    },
    [busyId, claim, onOpenAction, remote, step],
  );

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

  const streakInfo = streakQuery.data;
  const streakDays = streakInfo?.rewards.length ?? 7;
  const resetsAt = active ? Date.parse(active.resetsAt) : NaN;
  // The server's week summary spans every day of the week; the weekly list alone is the fallback for older servers.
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
