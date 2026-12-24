import { ALL_DISCIPLINES } from './athlete-content';
import type {
  TAthleteDisciplineFilter,
  IAthleteSummary,
  TCareerFilter,
  ICareerYear,
} from '../types/athlete.types';

/** Chuyển về chữ thường và bỏ dấu tiếng Việt để "duc anh" tìm được "Đức Anh". */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

/** Lọc VĐV theo nội dung thi và từ khoá (khớp không dấu trên tên hoặc đoàn). */
export function filterAthletes(
  athletes: readonly IAthleteSummary[],
  query: string,
  discipline: TAthleteDisciplineFilter,
): readonly IAthleteSummary[] {
  const needle = normalizeSearchText(query);

  // Loại VĐV không thi nội dung đang chọn trước, rồi mới so từ khoá
  return athletes.filter(athlete => {
    if (
      discipline !== ALL_DISCIPLINES &&
      !athlete.disciplines.includes(discipline)
    ) {
      return false;
    }
    return (
      needle === '' ||
      normalizeSearchText(`${athlete.name} ${athlete.team}`).includes(needle)
    );
  });
}

/** Đưa VĐV có ảnh lên trước; trong mỗi nhóm giữ nguyên thứ tự tên của server. */
export function putPhotosFirst(
  athletes: readonly IAthleteSummary[],
): readonly IAthleteSummary[] {
  return [
    ...athletes.filter(athlete => athlete.avatarUrl),
    ...athletes.filter(athlete => !athlete.avatarUrl),
  ];
}

/** 'Tất cả' theo sau là mọi nội dung thi có VĐV tham gia, xếp theo bảng chữ cái. */
export function disciplineFilters(
  athletes: readonly IAthleteSummary[],
): readonly TAthleteDisciplineFilter[] {
  const labels = new Set(athletes.flatMap(athlete => athlete.disciplines));
  return [ALL_DISCIPLINES, ...Array.from(labels).sort()];
}

/** VĐV nổi bật: người có nhiều HCV nhất trong số VĐV có hồ sơ; null khi chưa ai giành vàng. */
export function pickSpotlight(
  athletes: readonly IAthleteSummary[],
): IAthleteSummary | null {
  return athletes.reduce<IAthleteSummary | null>(
    (best, athlete) =>
      athlete.hasProfile &&
      athlete.goldMedals > 0 &&
      athlete.goldMedals > (best?.goldMedals ?? 0)
        ? athlete
        : best,
    null,
  );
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
