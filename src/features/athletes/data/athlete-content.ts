import type { CareerFilter } from '../types/athlete.types';

/** Nội dung cố định của các màn VĐV. Danh sách VĐV và hồ sơ lấy từ athlete-service. */

export const ALL_DISCIPLINES = 'Tất cả';

export const CAREER_FILTERS: readonly CareerFilter[] = [
  'Tất cả',
  'Huy chương',
  'Có video',
  'Cột mốc',
];
