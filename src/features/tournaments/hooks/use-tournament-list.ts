/**
 * Hook danh sách giải đấu của feature tournaments.
 * Luồng: TournamentListScreen -> useTournamentList (file này) -> TournamentListItem.
 * Các nhóm (đang diễn ra / sắp diễn ra / đã kết thúc) được suy ra từ `today`,
 * mặc định là ngày thật theo giờ Việt Nam; dữ liệu tĩnh vẫn đi qua đây (ADR-0019 mock seam).
 */
import { useMemo, useState } from 'react';

import { TOURNAMENT_LEVEL_FILTERS } from '../data/tournament-content';
import {
  buildTournamentSections,
  parseIsoDate,
  todayIso,
} from '../data/tournament-selectors';
import type {
  TTournamentLevelFilter,
  ITournamentSection,
} from '../types/tournament.types';
import { useTournaments } from './use-tournaments';

export interface IUseTournamentListOptions {
  /** Ngày ISO được coi là "hôm nay"; mặc định là ngày thật. */
  readonly today?: string;
}

export interface IUseTournamentListResult {
  readonly levels: readonly TTournamentLevelFilter[];
  readonly activeLevel: TTournamentLevelFilter;
  readonly selectLevel: (level: TTournamentLevelFilter) => void;
  readonly sections: readonly ITournamentSection[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
}

/** Bộ lọc cấp giải cùng các nhóm giải được tính theo `today` (truyền được từ ngoài để test). */
export function useTournamentList({
  today = todayIso(),
}: IUseTournamentListOptions = {}): IUseTournamentListResult {
  // Cấp giải đang lọc và danh sách giải dùng chung với màn chi tiết
  const [activeLevel, setActiveLevel] =
    useState<TTournamentLevelFilter>('Tất cả');
  const { tournaments, isLoading, isError, retry } = useTournaments();

  // Lọc theo cấp giải rồi gom nhóm theo trạng thái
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
