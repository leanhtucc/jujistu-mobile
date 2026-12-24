/**
 * Hook danh sách VĐV của feature athletes.
 * Luồng: AthleteListScreen -> useAthleteList (file này) -> AthleteSpotlightCard / AthleteListRow.
 * Danh sách tải theo trang; tìm kiếm, lọc nội dung thi và xếp VĐV có ảnh lên trước đều do server làm.
 */
import { useDebouncedValue } from '@jujistu/shared/hooks/use-debounced-value';
import { useTransientMessage } from '@jujistu/shared/hooks/use-transient-message';
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { ALL_DISCIPLINES } from '../data/athlete-content';
import { mergeAthletePages, nextAthletePage } from '../data/athlete-selectors';
import {
  getSpotlightAthleteApi,
  listAthleteDisciplinesApi,
  listAthletesApi,
} from '../services/athlete-service';
import type {
  IAthleteDiscipline,
  IAthleteSummary,
} from '../types/athlete.types';

// Query key của danh sách và hồ sơ VĐV (hồ sơ dùng chung với use-athlete-profile)
export const athleteKeys = {
  list: (search: string, discipline: string) =>
    ['athletes', 'list', search, discipline] as const,
  disciplines: ['athletes', 'disciplines'] as const,
  spotlight: ['athletes', 'spotlight'] as const,
  profile: (id: string) => ['athletes', 'profile', id] as const,
};

export interface IUseAthleteListResult {
  /** Đang tải trang đầu, chưa có gì để hiện. */
  readonly isLoading: boolean;
  /** Đang tải trang kế tiếp. */
  readonly isLoadingMore: boolean;
  readonly isError: boolean;
  /** Tải lại đúng phần vừa lỗi: trang đầu, hoặc trang kế tiếp. */
  readonly retry: () => void;
  readonly loadMore: () => void;
  readonly query: string;
  readonly setQuery: (value: string) => void;
  readonly disciplines: readonly IAthleteDiscipline[];
  readonly activeDiscipline: IAthleteDiscipline;
  readonly selectDiscipline: (value: IAthleteDiscipline) => void;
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

/**
 * Hook danh sách VĐV theo trang, kèm tìm kiếm, lọc nội dung thi và VĐV nổi bật (chỉ hiện khi chưa lọc).
 * `openAthlete` hiện thông báo tự ẩn khi VĐV chưa có hành trình.
 */
export function useAthleteList(): IUseAthleteListResult {
  const [query, setQuery] = useState('');
  const [activeDiscipline, setActiveDiscipline] = useState(ALL_DISCIPLINES);
  // Chờ người dùng ngừng gõ rồi mới hỏi server
  const search = useDebouncedValue(query.trim());

  // Đổi từ khoá hoặc bộ lọc là đổi key: bắt đầu lại từ trang 1, danh sách cũ còn hiện tới khi có danh sách mới
  const listQuery = useInfiniteQuery({
    queryKey: athleteKeys.list(search, activeDiscipline.code),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      listAthletesApi(
        { page: pageParam, search, discipline: activeDiscipline.code },
        signal,
      ),
    getNextPageParam: nextAthletePage,
    placeholderData: keepPreviousData,
  });
  const disciplinesQuery = useQuery({
    queryKey: athleteKeys.disciplines,
    queryFn: ({ signal }) => listAthleteDisciplinesApi(signal),
  });
  const spotlightQuery = useQuery({
    queryKey: athleteKeys.spotlight,
    queryFn: ({ signal }) => getSpotlightAthleteApi(signal),
  });

  const pages = listQuery.data?.pages;
  const athletes = useMemo(() => mergeAthletePages(pages ?? []), [pages]);
  const total = pages?.[0]?.total ?? 0;

  // Vuốt gần cuối thì tải trang kế; trang trước lỗi thì chờ người dùng bấm "Thử lại", không tự gọi mãi
  const {
    fetchNextPage,
    hasNextPage,
    isError,
    isFetchingNextPage,
    isFetchNextPageError,
    isPlaceholderData,
    refetch,
  } = listQuery;
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isError && !isPlaceholderData) {
      fetchNextPage();
    }
  }, [
    fetchNextPage,
    hasNextPage,
    isError,
    isFetchingNextPage,
    isPlaceholderData,
  ]);

  // Có hồ sơ thì điều hướng qua callback; chưa có thì hiện thông báo tự ẩn
  const { message: notice, show: showNotice } = useTransientMessage();
  const openAthlete = useCallback(
    (athlete: IAthleteSummary, onOpen?: (athleteId: string) => void) => {
      if (athlete.hasProfile) {
        onOpen?.(athlete.id);
        return;
      }
      showNotice(`Hồ sơ ${athlete.name} đang được cập nhật`);
    },
    [showNotice],
  );

  // Thẻ nổi bật chỉ hiện khi không tìm kiếm và không lọc nội dung thi
  const isFiltering =
    query.trim() !== '' || activeDiscipline.code !== ALL_DISCIPLINES.code;
  const spotlight = isFiltering ? null : spotlightQuery.data ?? null;

  return {
    isLoading: listQuery.isLoading,
    isLoadingMore: isFetchingNextPage,
    isError,
    retry: () => {
      if (isFetchNextPageError) {
        fetchNextPage();
      } else {
        refetch();
      }
    },
    loadMore,
    query,
    setQuery,
    disciplines: useMemo(
      () => [ALL_DISCIPLINES, ...(disciplinesQuery.data ?? [])],
      [disciplinesQuery.data],
    ),
    activeDiscipline,
    selectDiscipline: setActiveDiscipline,
    spotlight,
    spotlightTeaser: spotlight
      ? [`${spotlight.goldMedals} HCV`, spotlight.team]
          .filter(Boolean)
          .join(' · ')
      : '',
    listTitle:
      activeDiscipline.code === ALL_DISCIPLINES.code
        ? 'TẤT CẢ VĐV · MÙA 2026'
        : activeDiscipline.label.toUpperCase(),
    countLabel: `${total} VĐV`,
    athletes,
    isEmpty: !listQuery.isLoading && !isError && athletes.length === 0,
    notice,
    openAthlete,
  };
}
