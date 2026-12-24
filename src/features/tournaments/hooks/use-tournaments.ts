/**
 * Hook dữ liệu của feature tournaments: danh sách sự kiện công khai từ server.
 * Màn danh sách và màn chi tiết dùng chung một query key, nên mở một giải không cần gọi API lần hai.
 */
import { useScreenActive } from '@jujistu/shared/hooks/use-screen-active';
import { useQuery } from '@tanstack/react-query';

import {
  getTournamentResultsApi,
  getTournamentScheduleApi,
  listTournamentsApi,
} from '../services/tournament-service';
import type {
  ITournament,
  ITournamentMatch,
  ITournamentResults,
  ITournamentSchedule,
} from '../types/tournament.types';

// Query key của danh sách giải
export const tournamentKeys = {
  list: ['tournaments', 'list'] as const,
};

export interface IUseTournamentsResult {
  readonly tournaments: readonly ITournament[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
}

/** Danh sách giải công khai; `isLoading` chỉ true trước lần phản hồi đầu tiên. */
export function useTournaments(): IUseTournamentsResult {
  const query = useQuery({
    queryKey: tournamentKeys.list, // tên ngăn: ['tournaments', 'list']
    queryFn: ({ signal }) => listTournamentsApi(signal),
  });
  return {
    tournaments: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    retry: () => {
      query.refetch();
    },
  };
}

/** Khoảng cách giữa hai lần hỏi lại lịch và kết quả khi người dùng đang xem. */
const LIVE_REFRESH_MS = 5_000;

/**
 * Cách tải dữ liệu đổi trong lúc giải diễn ra (trận đang đấu, kết quả).
 * Server không đẩy lịch qua socket nên app tự hỏi lại; màn bị che thì ngừng hỏi.
 */
function useLiveRefresh() {
  const isScreenActive = useScreenActive();
  return {
    staleTime: 0, // mở lại màn là tải mới, không dùng bản cũ 5 phút như mặc định
    refetchInterval: isScreenActive ? LIVE_REFRESH_MS : (false as const),
  };
}

/** Lịch đã công bố của một giải từ API, tự cập nhật khi đang xem; giải tĩnh thì bỏ qua (không gọi request). */
export function useTournamentSchedule(
  tournamentId: string,
  enabled: boolean,
): ITournamentSchedule | undefined {
  const liveRefresh = useLiveRefresh();
  return useQuery({
    ...liveRefresh,
    queryKey: ['tournaments', 'schedule', tournamentId] as const,
    queryFn: ({ signal }) => getTournamentScheduleApi(tournamentId, signal),
    enabled,
  }).data;
}

/** Tra một trận trong lịch của giải; mở từ màn lịch thì lịch đã có sẵn nên hiện được ngay. */
export function useTournamentMatch(
  tournamentId: string,
  matchId: number,
): ITournamentMatch | undefined {
  const schedule = useTournamentSchedule(tournamentId, true);
  return schedule?.entriesByDay
    .flat()
    .find(entry => entry.match?.id === matchId)?.match;
}

/** Kết quả và tổng sắp của một giải từ API, tự cập nhật khi đang xem; giải tĩnh thì bỏ qua (không gọi request). */
export function useTournamentResults(
  tournamentId: string,
  enabled: boolean,
): ITournamentResults | undefined {
  const liveRefresh = useLiveRefresh();
  return useQuery({
    ...liveRefresh,
    queryKey: ['tournaments', 'results', tournamentId] as const,
    queryFn: ({ signal }) => getTournamentResultsApi(tournamentId, signal),
    enabled,
  }).data;
}
