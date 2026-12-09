import { ALL_DISCIPLINES } from './athlete-content';
import type {
  AthleteDisciplineFilter,
  AthleteSummary,
  CareerFilter,
  CareerYear,
} from '../types/athlete.types';

/** Lower-cases and strips Vietnamese diacritics so "duc anh" finds "Đức Anh". */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

export function filterAthletes(
  athletes: readonly AthleteSummary[],
  query: string,
  discipline: AthleteDisciplineFilter,
): readonly AthleteSummary[] {
  const needle = normalizeSearchText(query);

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

/** 'Tất cả' followed by every discipline some athlete competes in, alphabetically. */
export function disciplineFilters(
  athletes: readonly AthleteSummary[],
): readonly AthleteDisciplineFilter[] {
  const labels = new Set(athletes.flatMap(athlete => athlete.disciplines));
  return [ALL_DISCIPLINES, ...Array.from(labels).sort()];
}

/** Featured athlete: the most gold medals among athletes with a profile; null when none won gold. */
export function pickSpotlight(
  athletes: readonly AthleteSummary[],
): AthleteSummary | null {
  return athletes.reduce<AthleteSummary | null>(
    (best, athlete) =>
      athlete.hasProfile &&
      athlete.goldMedals > 0 &&
      athlete.goldMedals > (best?.goldMedals ?? 0)
        ? athlete
        : best,
    null,
  );
}

export function filterCareer(
  career: readonly CareerYear[],
  filter: CareerFilter,
): readonly CareerYear[] {
  if (filter === 'Tất cả') {
    return career;
  }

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
