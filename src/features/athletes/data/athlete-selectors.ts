import type {
  IAthletePage,
  IAthleteSummary,
  TCareerFilter,
  ICareerYear,
} from '../types/athlete.types';

/** Số của trang kế tiếp, hoặc `undefined` khi đã tải tới trang cuối. */
export function nextAthletePage(last: IAthletePage): number | undefined {
  return last.page * last.limit < last.total ? last.page + 1 : undefined;
}

/**
 * Nối các trang đã tải thành một danh sách, mỗi VĐV một lần.
 * Ai đó vừa được thêm ảnh thì nhảy lên đầu và đẩy người khác sang trang sau, nên hai trang có thể trùng người.
 */
export function mergeAthletePages(
  pages: readonly IAthletePage[],
): readonly IAthleteSummary[] {
  const byId = new Map<string, IAthleteSummary>();
  for (const athlete of pages.flatMap(page => page.items)) {
    if (!byId.has(athlete.id)) {
      byId.set(athlete.id, athlete);
    }
  }
  return [...byId.values()];
}

/** Lọc dòng thời gian sự nghiệp theo bộ lọc (huy chương, có video, cột mốc); bỏ các năm không còn mục nào. */
export function filterCareer(
  career: readonly ICareerYear[],
  filter: TCareerFilter,
): readonly ICareerYear[] {
  if (filter === 'Tất cả') {
    return career;
  }

  // Cột mốc không có huy chương hay video nên chỉ khớp bộ lọc "Cột mốc"
  return career
    .map(year => ({
      year: year.year,
      items: year.items.filter(item => {
        if (filter === 'Cột mốc') {
          return item.kind === 'milestone';
        }
        if (item.kind === 'milestone') {
          return false;
        }
        return filter === 'Huy chương' ? item.isMedal : item.hasVideo;
      }),
    }))
    .filter(year => year.items.length > 0);
}
