/**
 * Hook dữ liệu của feature tournaments: danh sách sự kiện công khai từ server.
 * Màn danh sách và màn chi tiết dùng chung một query key, nên mở một giải không cần gọi API lần hai.
 */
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

/** Lịch đã công bố của một giải từ API; giải tĩnh thì bỏ qua (không gọi request). */
export function useTournamentSchedule(
  tournamentId: string,
  enabled: boolean,
): ITournamentSchedule | undefined {
  return useQuery({
    queryKey: ['tournaments', 'schedule', tournamentId] as const,
    queryFn: ({ signal }) => getTournamentScheduleApi(tournamentId, signal),
    enabled,
  }).data;
}

/** Tra một trận trong lịch của giải; mở từ màn lịch thì lịch đã có sẵn, không gọi API lần nữa. */
export function useTournamentMatch(
  tournamentId: string,
  matchId: number,
): ITournamentMatch | undefined {
  const schedule = useTournamentSchedule(tournamentId, true);
  return schedule?.entriesByDay
    .flat()
    .find(entry => entry.match?.id === matchId)?.match;
}

/** Kết quả và tổng sắp của một giải từ API; giải tĩnh thì bỏ qua (không gọi request). */
export function useTournamentResults(
  tournamentId: string,
  enabled: boolean,
): ITournamentResults | undefined {
  return useQuery({
    queryKey: ['tournaments', 'results', tournamentId] as const,
    queryFn: ({ signal }) => getTournamentResultsApi(tournamentId, signal),
    enabled,
  }).data;
}
