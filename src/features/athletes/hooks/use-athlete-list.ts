/**
 * Hook danh sách VĐV của feature athletes.
 * Luồng: AthleteListScreen -> useAthleteList (file này) -> AthleteSpotlightCard / AthleteListRow.
 * VĐV lấy từ `/public/athletes`; tìm kiếm và lọc nội dung thi chạy ở phía client.
 */
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ALL_DISCIPLINES } from '../data/athlete-content';
import {
  disciplineFilters,
  filterAthletes,
  pickSpotlight,
  putPhotosFirst,
} from '../data/athlete-selectors';
import { listAthletesApi } from '../services/athlete-service';
import type {
  TAthleteDisciplineFilter,
  IAthleteSummary,
} from '../types/athlete.types';

// Query key của danh sách và hồ sơ VĐV (hồ sơ dùng chung với use-athlete-profile)
export const athleteKeys = {
  list: ['athletes', 'list'] as const,
  profile: (id: string) => ['athletes', 'profile', id] as const,
};

export interface IUseAthleteListResult {
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
  readonly query: string;
  readonly setQuery: (value: string) => void;
  readonly disciplines: readonly TAthleteDisciplineFilter[];
  readonly activeDiscipline: TAthleteDisciplineFilter;
  readonly selectDiscipline: (value: TAthleteDisciplineFilter) => void;
  /** VĐV nổi bật, chỉ hiện khi không có tìm kiếm hay bộ lọc nào. */
  readonly spotlight: IAthleteSummary | null;
  readonly spotlightTeaser: string;
  readonly listTitle: string;
  readonly countLabel: string;
  readonly athletes: readonly IAthleteSummary[];
  readonly isEmpty: boolean;
  /** Thông báo tạm thời khi VĐV chưa có hành trình. */
  readonly notice: string | null;
  /** Mở hành trình, hoặc hiện thông báo khi chưa có hành trình được công bố. */
  readonly openAthlete: (
    athlete: IAthleteSummary,
    onOpen?: (athleteId: string) => void,
  ) => void;
}

// Thời gian hiện thông báo "hồ sơ đang cập nhật" trước khi tự ẩn
const NOTICE_DURATION_MS = 2400;

/**
 * Hook tìm kiếm, lọc nội dung thi và danh sách VĐV kết quả; VĐV nổi bật chỉ hiện khi chưa lọc.
 * `openAthlete` hiện thông báo có hẹn giờ tự ẩn khi VĐV chưa có hành trình.
 */
export function useAthleteList(): IUseAthleteListResult {
  // Tải danh sách VĐV một lần; tìm kiếm và lọc chạy trên dữ liệu đã có
  const listQuery = useQuery({
    queryKey: athleteKeys.list,
    queryFn: ({ signal }) => listAthletesApi(signal),
    // signal: rời màn hình trước khi tải xong thì request bị huỷ
  });
  const all = listQuery.data;
  const [query, setQuery] = useState('');
  const [activeDiscipline, setActiveDiscipline] =
    useState<TAthleteDisciplineFilter>(ALL_DISCIPLINES);

  // Danh sách sau lọc (VĐV có ảnh đứng trước) và VĐV nổi bật (tính trên toàn bộ danh sách, không theo bộ lọc)
  const athletes = useMemo(
    () => putPhotosFirst(filterAthletes(all ?? [], query, activeDiscipline)),
    [all, query, activeDiscipline],
  );
  const spotlight = useMemo(() => pickSpotlight(all ?? []), [all]);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Huỷ timer của thông báo khi hook unmount
  useEffect(
    () => () => {
      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current);
      }
    },
    [],
  );

  // Có hồ sơ thì điều hướng qua callback; chưa có thì hiện thông báo rồi tự ẩn sau NOTICE_DURATION_MS
  const openAthlete = useCallback(
    (athlete: IAthleteSummary, onOpen?: (athleteId: string) => void) => {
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

  // Thẻ nổi bật chỉ hiện khi không tìm kiếm và không lọc nội dung thi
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
