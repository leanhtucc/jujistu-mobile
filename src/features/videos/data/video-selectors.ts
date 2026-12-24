// Hàm thuần cho feature videos: danh sách nhóm, lọc theo nhóm, từ khoá và gợi ý video khác.
import type { IFeaturedVideo } from '../types/video.types';

/** Tab hiện mọi video. */
export const ALL_CATEGORIES = 'Tất cả';

/** Các tab nhóm: "Tất cả" rồi tới từng nhóm theo thứ tự xuất hiện trong danh sách. */
export function listVideoCategories(
  videos: readonly IFeaturedVideo[],
): readonly string[] {
  return [
    ...new Set([
      ALL_CATEGORIES,
      ...videos.map(video => video.category).filter(Boolean),
    ]),
  ];
}

/** Tối đa 10 video khác để xem tiếp: cùng nhóm với `current` trước, giữ thứ tự server trong mỗi phần. */
export function listOtherVideos(
  videos: readonly IFeaturedVideo[],
  current: IFeaturedVideo,
): readonly IFeaturedVideo[] {
  const others = videos.filter(video => video.id !== current.id);
  // category rỗng nghĩa là chưa có nhóm, không phải một nhóm chung
  const isSameCategory = (video: IFeaturedVideo) =>
    current.category !== '' && video.category === current.category;
  return [
    ...others.filter(isSameCategory),
    ...others.filter(video => !isSameCategory(video)),
  ].slice(0, 10);
}

/** Chuyển về chữ thường và bỏ dấu để "doi dau" khớp với "Đối đầu". */
function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

/** Lọc video theo nhóm và từ khoá tìm trong tiêu đề, không phân biệt dấu. */
export function filterVideos(
  videos: readonly IFeaturedVideo[],
  category: string,
  searchQuery: string,
): readonly IFeaturedVideo[] {
  const query = normalizeSearch(searchQuery);
  return videos.filter(
    video =>
      (category === ALL_CATEGORIES || video.category === category) &&
      normalizeSearch(video.title).includes(query),
  );
}
