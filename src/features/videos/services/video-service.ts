/**
 * Service của feature videos: gọi `/public/videos` (không cần đăng nhập).
 * Luồng: useVideos / useCountVideoView -> service này -> apiRequest.
 */
import { apiRequest, VIDEO_API_PATHS } from '@jujistu/shared/services/api';
import { formatDate } from '@jujistu/shared/utils/format-date';

import type { IFeaturedVideo } from '../types/video.types';

type TWire = Record<string, unknown>;

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

// Id YouTube được ghép vào URL trình phát nên chỉ nhận đúng dạng 11 ký tự
const YOUTUBE_ID = /^[\w-]{11}$/;

/** Đổi một trang `GET /public/videos` thành danh sách video; bỏ video không có id YouTube hợp lệ. */
export function parseVideos(value: unknown): readonly IFeaturedVideo[] {
  const items = (value as TWire | null)?.items;
  if (!Array.isArray(items)) {
    throw new Error('Malformed video list: expected items.');
  }
  return (items as TWire[])
    .filter(item => YOUTUBE_ID.test(text(item?.youtube_id)))
    .map(item => ({
      id: String(item.id),
      category: text(item.category),
      title: text(item.title),
      publishedAt: formatDate(text(item.created_at)),
      thumbnail: { uri: text(item.thumbnail_url) },
      youtubeId: text(item.youtube_id),
    }));
}

/** Thư viện video công khai theo thứ tự server sắp. */
export async function listVideosApi(
  signal?: AbortSignal,
): Promise<readonly IFeaturedVideo[]> {
  // shortcut: chỉ lấy 100 video đầu, thêm phân trang khi thư viện vượt số này
  return parseVideos(
    await apiRequest<unknown>(`${VIDEO_API_PATHS.videos}?limit=100`, {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

/** Cộng một lượt xem cho video. */
export async function addVideoViewApi(id: string): Promise<void> {
  await apiRequest<unknown>(VIDEO_API_PATHS.view(id), {
    method: 'POST',
    skipAuth: true,
  });
}
