/**
 * Tournaments feature, data hook: the public event list from the server.
 * Shared by the list and the detail screens through one query key, so opening a tournament
 * needs no second request.
 */
import { useQuery } from '@tanstack/react-query';

import {
  getTournamentSchedule,
  listTournaments,
} from '../services/tournament-service';
import type { Tournament, TournamentSchedule } from '../types/tournament.types';

export const tournamentKeys = {
  list: ['tournaments', 'list'] as const,
};

export interface UseTournamentsResult {
  readonly tournaments: readonly Tournament[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
}

/** Public tournaments; `isLoading` is only true before the first answer. */
export function useTournaments(): UseTournamentsResult {
  const query = useQuery({
    queryKey: tournamentKeys.list,
    queryFn: ({ signal }) => listTournaments(signal),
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

/** Published schedule of one API tournament; skipped (no request) for static tournaments. */
export function useTournamentSchedule(
  tournamentId: string,
  enabled: boolean,
): TournamentSchedule | undefined {
  return useQuery({
    queryKey: ['tournaments', 'schedule', tournamentId] as const,
    queryFn: ({ signal }) => getTournamentSchedule(tournamentId, signal),
    enabled,
  }).data;
}
