/**
 * Tournaments feature, list hook.
 * Flow: TournamentListScreen -> useTournamentList (this file) -> TournamentListItem.
 * Sections (ongoing / upcoming / finished) are derived from `today`, which defaults
 * to a fixed reference day while data is static (ADR-0019 mock seam).
 */
import { useMemo, useState } from 'react';

import { TOURNAMENT_LEVEL_FILTERS } from '../data/tournament-content';
import {
  buildTournamentSections,
  parseIsoDate,
  todayIso,
} from '../data/tournament-selectors';
import type {
  TournamentLevelFilter,
  TournamentSection,
} from '../types/tournament.types';
import { useTournaments } from './use-tournaments';

export interface UseTournamentListOptions {
  /** ISO date treated as "today". Defaults to the real date. */
  readonly today?: string;
}

export interface UseTournamentListResult {
  readonly levels: readonly TournamentLevelFilter[];
  readonly activeLevel: TournamentLevelFilter;
  readonly selectLevel: (level: TournamentLevelFilter) => void;
  readonly sections: readonly TournamentSection[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
}

/** Level filter plus the tournament sections computed for `today` (injectable for tests). */
export function useTournamentList({
  today = todayIso(),
}: UseTournamentListOptions = {}): UseTournamentListResult {
  const [activeLevel, setActiveLevel] =
    useState<TournamentLevelFilter>('Tất cả');
  const { tournaments, isLoading, isError, retry } = useTournaments();

  const sections = useMemo(
    () =>
      buildTournamentSections(activeLevel, parseIsoDate(today), tournaments),
    [activeLevel, today, tournaments],
  );

  return {
    levels: TOURNAMENT_LEVEL_FILTERS,
    activeLevel,
    selectLevel: setActiveLevel,
    sections,
    isLoading,
    isError,
    retry,
  };
}
