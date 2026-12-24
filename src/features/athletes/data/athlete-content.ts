import type { IAthleteDiscipline, TCareerFilter } from '../types/athlete.types';

/** Nội dung cố định của các màn VĐV. Danh sách VĐV và hồ sơ lấy từ athlete-service. */

/** Nút lọc đầu tiên: không lọc theo nội dung thi. */
export const ALL_DISCIPLINES: IAthleteDiscipline = {
  code: '',
  label: 'Tất cả',
};

export const CAREER_FILTERS: readonly TCareerFilter[] = [
  'Tất cả',
  'Huy chương',
  'Có video',
  'Cột mốc',
];
