/**
 * Hook dữ liệu của feature videos.
 * Màn thư viện và màn phát dùng chung một query key nên mở video không cần gọi API lần hai.
 */
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { addVideoViewApi, listVideosApi } from '../services/video-service';
import type { IFeaturedVideo } from '../types/video.types';

// Query key của thư viện video
export const videoKeys = {
  list: ['videos', 'list'] as const,
};

export interface IUseVideosResult {
  readonly videos: readonly IFeaturedVideo[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly retry: () => void;
}

const NO_VIDEOS: readonly IFeaturedVideo[] = [];

/** Thư viện video công khai; `isLoading` chỉ true trước lần phản hồi đầu tiên. */
export function useVideos(): IUseVideosResult {
  const query = useQuery({
    queryKey: videoKeys.list,
    queryFn: ({ signal }) => listVideosApi(signal),
  });
  return {
    videos: query.data ?? NO_VIDEOS,
    isLoading: query.isLoading,
    isError: query.isError,
    retry: () => {
      query.refetch();
    },
  };
}

/** Cộng một lượt xem mỗi lần mở video; lỗi bị bỏ qua vì không ảnh hưởng người xem. */
export function useCountVideoView(videoId: string | undefined): void {
  useEffect(() => {
    if (videoId) {
      addVideoViewApi(videoId).catch(() => undefined);
    }
  }, [videoId]);
}
