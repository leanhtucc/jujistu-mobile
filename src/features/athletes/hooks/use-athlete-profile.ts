/**
 * Hook hồ sơ VĐV của feature athletes.
 * Luồng: AthleteJourneyScreen -> useAthleteProfile (file này) -> athlete-service.getAthleteProfileApi.
 * Mở hồ sơ sẽ tính một bước của nhiệm vụ "xem VĐV".
 */
import { useTrackMission } from '@jujistu/shared/hooks/use-track-mission';
import { NotFoundError } from '@jujistu/shared/services/api';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { CAREER_FILTERS } from '../data/athlete-content';
import { filterCareer } from '../data/athlete-selectors';
import { getAthleteProfileApi } from '../services/athlete-service';
import type {
  IAthleteProfile,
  IAthleteSummary,
  TCareerFilter,
  ICareerYear,
} from '../types/athlete.types';
import { athleteKeys } from './use-athlete-list';

export interface IUseAthleteProfileOptions {
  readonly athleteId?: string;
}

export interface IUseAthleteProfileResult {
  readonly isLoading: boolean;
  /** Lỗi mạng hoặc server; VĐV không tồn tại thì `athlete === null` chứ không phải lỗi. */
  readonly isError: boolean;
  readonly retry: () => void;
  readonly athlete: IAthleteSummary | null;
  readonly profile: IAthleteProfile | null;
  readonly filters: readonly TCareerFilter[];
  readonly activeFilter: TCareerFilter;
  readonly selectFilter: (filter: TCareerFilter) => void;
  readonly career: readonly ICareerYear[];
  readonly isExpanded: (eventId: string) => boolean;
  readonly toggleEvent: (eventId: string) => void;
  readonly following: boolean;
  readonly toggleFollow: () => void;
}

// Lỗi 404 (VĐV không tồn tại) không coi là lỗi mạng và không retry
const isNotFound = (error: unknown) => error instanceof NotFoundError;

/** Hook view model hồ sơ một VĐV: bộ lọc sự nghiệp, các giải đang mở rộng và nút theo dõi; mở hồ sơ tính nhiệm vụ VIEW_ATHLETE. */
export function useAthleteProfile({
  athleteId,
}: IUseAthleteProfileOptions): IUseAthleteProfileResult {
  // Tải hồ sơ; VĐV không tồn tại thì không retry, lỗi khác retry tối đa 2 lần
  const query = useQuery({
    queryKey: athleteKeys.profile(athleteId ?? ''),
    queryFn: ({ signal }) => getAthleteProfileApi(athleteId ?? '', signal),
    enabled: !!athleteId,
    retry: (failures, error) => !isNotFound(error) && failures < 2,
  });
  const athlete = query.data?.athlete ?? null;
  const profile = query.data?.profile ?? null;
  // Ghi nhận bước nhiệm vụ xem VĐV khi hồ sơ đã tải xong
  useTrackMission(
    'VIEW_ATHLETE',
    profile ? `athlete:${profile.athleteId}` : null,
  );

  const [activeFilter, setActiveFilter] = useState<TCareerFilter>('Tất cả');
  // State UI: bộ lọc sự nghiệp, các giải đã bật/tắt tay (giải mới nhất mặc định mở) và trạng thái theo dõi
  const [toggled, setToggled] = useState<ReadonlySet<string>>(() => new Set());
  const firstEventId = profile?.career[0]?.items[0]?.id;
  const [following, setFollowing] = useState(false);

  // Giải mới nhất mặc định mở nên trạng thái hiện tại là XOR giữa việc đã bật/tắt tay và việc là giải đầu tiên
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

  // Sự nghiệp theo bộ lọc; chỉ hiện chip "Cột mốc" khi hồ sơ có cột mốc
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
