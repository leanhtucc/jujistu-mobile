/**
 * Athletes feature, list hook.
 * Flow: AthleteListScreen -> useAthleteList (this file) -> AthleteSpotlightCard / AthleteListRow.
 * Athletes come from `/public/athletes` (one page of 100); search and discipline filter run locally.
 */
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ALL_DISCIPLINES } from '../data/athlete-content';
import {
  disciplineFilters,
  filterAthletes,
  pickSpotlight,
} from '../data/athlete-selectors';
import { listAthletes } from '../services/athlete-service';
import type {
  AthleteDisciplineFilter,
  AthleteSummary,
} from '../types/athlete.types';

export const athleteKeys = {
  list: ['athletes', 'list'] as const,
  profile: (id: string) => ['athletes', 'profile', id] as const,
};

export interface UseAthleteListResult {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
  readonly query: string;
  readonly setQuery: (value: string) => void;
  readonly disciplines: readonly AthleteDisciplineFilter[];
  readonly activeDiscipline: AthleteDisciplineFilter;
  readonly selectDiscipline: (value: AthleteDisciplineFilter) => void;
  /** Spotlight athlete, shown only while no search or filter is active. */
  readonly spotlight: AthleteSummary | null;
  readonly spotlightTeaser: string;
  readonly listTitle: string;
  readonly countLabel: string;
  readonly athletes: readonly AthleteSummary[];
  readonly isEmpty: boolean;
  /** Transient message shown when an athlete has no journey yet. */
  readonly notice: string | null;
  /** Opens the journey, or raises a notice when none is published. */
  readonly openAthlete: (
    athlete: AthleteSummary,
    onOpen?: (athleteId: string) => void,
  ) => void;
}

const NOTICE_DURATION_MS = 2400;

/**
 * Search text, discipline filter and the resulting list. The spotlight athlete shows only
 * while no filter is active. `openAthlete` raises a timed notice when the athlete has no journey.
 */
export function useAthleteList(): UseAthleteListResult {
  const listQuery = useQuery({
    queryKey: athleteKeys.list,
    queryFn: ({ signal }) => listAthletes(signal),
  });
  const all = listQuery.data;
  const [query, setQuery] = useState('');
  const [activeDiscipline, setActiveDiscipline] =
    useState<AthleteDisciplineFilter>(ALL_DISCIPLINES);

  const athletes = useMemo(
    () => filterAthletes(all ?? [], query, activeDiscipline),
    [all, query, activeDiscipline],
  );
  const spotlight = useMemo(() => pickSpotlight(all ?? []), [all]);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current);
      }
    },
    [],
  );

  const openAthlete = useCallback(
    (athlete: AthleteSummary, onOpen?: (athleteId: string) => void) => {
      if (athlete.hasProfile) {
        onOpen?.(athlete.id);
        return;
      }
      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current);
      }
      setNotice(`Hồ sơ ${athlete.name} đang được cập nhật`);
      noticeTimer.current = setTimeout(
        () => setNotice(null),
        NOTICE_DURATION_MS,
      );
    },
    [],
  );

  const showSpotlight =
    query.trim() === '' && activeDiscipline === ALL_DISCIPLINES;

  return {
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    retry: () => {
      listQuery.refetch();
    },
    query,
    setQuery,
    disciplines: useMemo(() => disciplineFilters(all ?? []), [all]),
    activeDiscipline,
    selectDiscipline: setActiveDiscipline,
    spotlight: showSpotlight ? spotlight : null,
    spotlightTeaser: spotlight
      ? [`${spotlight.goldMedals} HCV`, spotlight.team]
          .filter(Boolean)
          .join(' · ')
      : '',
    listTitle:
      activeDiscipline === ALL_DISCIPLINES
        ? 'TẤT CẢ VĐV · MÙA 2026'
        : activeDiscipline.toUpperCase(),
    countLabel: `${athletes.length} VĐV`,
    athletes,
    isEmpty: !listQuery.isLoading && athletes.length === 0,
    notice,
    openAthlete,
  };
}
