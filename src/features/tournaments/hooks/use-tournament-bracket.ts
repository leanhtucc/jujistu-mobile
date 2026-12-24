/**
 * Hook sơ đồ nhánh đấu: danh sách hạng mục có sơ đồ, hạng mục đang chọn và sơ đồ của hạng mục đó.
 * Luồng: useTournamentDetail -> file này -> bracket-service. Chỉ tải sơ đồ khi tab Nhánh đấu đang mở.
 */
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import {
  getBracketApi,
  listBracketCategoriesApi,
} from '../services/bracket-service';
import type { IBracket, IBracketCategory } from '../types/tournament.types';

/** Có trận đang đấu thì tải lại sơ đồ theo nhịp này để thấy người thắng. */
const LIVE_REFETCH_MS = 15_000;

const NO_CATEGORIES: readonly IBracketCategory[] = [];

/** Hạng mục có sơ đồ của một giải từ API; giải tĩnh thì bỏ qua (không gọi request). */
export function useBracketCategories(
  tournamentId: string,
  enabled: boolean,
): readonly IBracketCategory[] {
  const { data } = useQuery({
    queryKey: ['tournaments', 'bracket-categories', tournamentId] as const,
    queryFn: ({ signal }) => listBracketCategoriesApi(tournamentId, signal),
    enabled,
  });
  return data ?? NO_CATEGORIES;
}

export interface IUseTournamentBracketResult {
  readonly categories: readonly IBracketCategory[];
  /** Hạng mục đang xem; undefined khi giải chưa có sơ đồ nào. */
  readonly category: IBracketCategory | undefined;
  readonly selectCategory: (categoryId: number) => void;
  /** undefined khi chưa tải xong, null khi ban tổ chức đã gỡ sơ đồ xuống. */
  readonly bracket: IBracket | null | undefined;
  readonly isError: boolean;
  readonly retry: () => void;
}

/** Sơ đồ của hạng mục đang chọn; mặc định là hạng mục đầu tiên. */
export function useTournamentBracket(
  categories: readonly IBracketCategory[],
  isActive: boolean,
): IUseTournamentBracketResult {
  const [pickedId, selectCategory] = useState<number | null>(null);
  const category =
    categories.find(item => item.id === pickedId) ?? categories[0];

  const query = useQuery({
    queryKey: ['tournaments', 'bracket', category?.id] as const,
    queryFn: ({ signal }) => getBracketApi(category.id, signal),
    enabled: isActive && category !== undefined,
    // Sơ đồ đổi sau mỗi trận nên mở lại tab hoặc đổi hạng mục là tải mới
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.rounds.some(round =>
        round.matches.some(match => match.status === 'live'),
      )
        ? LIVE_REFETCH_MS
        : false,
  });

  return {
    categories,
    category,
    selectCategory,
    bracket: query.data,
    isError: query.isError,
    retry: () => {
      query.refetch();
    },
  };
}
