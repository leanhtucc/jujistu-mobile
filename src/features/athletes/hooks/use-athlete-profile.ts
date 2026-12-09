/**
 * Athletes feature, profile hook.
 * Flow: AthleteJourneyScreen -> useAthleteProfile (this file) -> athlete-service.getAthleteProfile.
 * Opening a profile counts a step of the "view athletes" mission.
 */
import { useTrackMission } from '@jujistu/shared/hooks/use-track-mission';
import { NotFoundError } from '@jujistu/shared/services/api';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { CAREER_FILTERS } from '../data/athlete-content';
import { filterCareer } from '../data/athlete-selectors';
import { getAthleteProfile } from '../services/athlete-service';
import type {
  AthleteProfile,
  AthleteSummary,
  CareerFilter,
  CareerYear,
} from '../types/athlete.types';
import { athleteKeys } from './use-athlete-list';

export interface UseAthleteProfileOptions {
  readonly athleteId?: string;
}

export interface UseAthleteProfileResult {
  readonly isLoading: boolean;
  /** A network or server failure; a missing athlete is `athlete === null` instead. */
  readonly isError: boolean;
  readonly retry: () => void;
  readonly athlete: AthleteSummary | null;
  readonly profile: AthleteProfile | null;
  readonly filters: readonly CareerFilter[];
  readonly activeFilter: CareerFilter;
  readonly selectFilter: (filter: CareerFilter) => void;
  readonly career: readonly CareerYear[];
  readonly isExpanded: (eventId: string) => boolean;
  readonly toggleEvent: (eventId: string) => void;
  readonly following: boolean;
  readonly toggleFollow: () => void;
}

const isNotFound = (error: unknown) => error instanceof NotFoundError;

/** Profile view model for one athlete: career filter, expanded events and follow toggle. */
export function useAthleteProfile({
  athleteId,
}: UseAthleteProfileOptions): UseAthleteProfileResult {
  const query = useQuery({
    queryKey: athleteKeys.profile(athleteId ?? ''),
    queryFn: ({ signal }) => getAthleteProfile(athleteId ?? '', signal),
    enabled: !!athleteId,
    retry: (failures, error) => !isNotFound(error) && failures < 2,
  });
  const athlete = query.data?.athlete ?? null;
  const profile = query.data?.profile ?? null;
  useTrackMission(
    'VIEW_ATHLETE',
    profile ? `athlete:${profile.athleteId}` : null,
  );

  const [activeFilter, setActiveFilter] = useState<CareerFilter>('Tất cả');
  // The newest event starts expanded.
  const [toggled, setToggled] = useState<ReadonlySet<string>>(() => new Set());
  const firstEventId = profile?.career[0]?.items[0]?.id;
  const [following, setFollowing] = useState(false);

  const toggleEvent = useCallback((eventId: string) => {
    setToggled(current => {
      const next = new Set(current);
      if (next.has(eventId)) {
        next.delete(eventId);
      } else {
        next.add(eventId);
      }
      return next;
    });
  }, []);
  const isExpanded = useCallback(
    (eventId: string) => toggled.has(eventId) !== (eventId === firstEventId),
    [firstEventId, toggled],
  );
  const toggleFollow = useCallback(() => setFollowing(value => !value), []);

  const career = useMemo(
    () => (profile ? filterCareer(profile.career, activeFilter) : []),
    [profile, activeFilter],
  );
  const hasMilestones = !!profile?.career.some(year =>
    year.items.some(item => item.kind === 'milestone'),
  );

  return {
    isLoading: query.isLoading,
    isError: query.isError && !isNotFound(query.error),
    retry: () => {
      query.refetch();
    },
    athlete,
    profile,
    filters: hasMilestones
      ? CAREER_FILTERS
      : CAREER_FILTERS.filter(filter => filter !== 'Cột mốc'),
    activeFilter,
    selectFilter: setActiveFilter,
    career,
    isExpanded,
    toggleEvent,
    following,
    toggleFollow,
  };
}
