/**
 * Video flow fixtures (test-only).
 * Flow: VideoLibraryScreen (search + category tabs -> list) -> VideoPlayerScreen.
 * Fake data only.
 */
import type { IFeaturedVideo } from '@jujistu/features/videos/types/video.types';

const THUMBNAIL = { uri: 'https://example.test/videos/thumb.jpg' };

/** Playable on-demand video. */
export const VIDEO_VOD: IFeaturedVideo = {
  id: 'fx-vod',
  category: 'Highlight',
  title: 'Đối đầu thử nghiệm',
  publishedAt: '01/01/2026',
  thumbnail: THUMBNAIL,
  youtubeId: 'aaaaaaaaaaa',
};

/** Very long title for truncation. */
export const VIDEO_LONG_TITLE: IFeaturedVideo = {
  ...VIDEO_VOD,
  id: 'fx-long',
  category: 'Tin tức',
  title:
    'Toàn cảnh giải vô địch Jujitsu Quốc gia mở rộng với hàng trăm vận động viên đến từ khắp các tỉnh thành trên cả nước',
};

/** One video per category, in tab order. */
export const VIDEO_LIST: readonly IFeaturedVideo[] = [
  VIDEO_VOD,
  VIDEO_LONG_TITLE,
  {
    ...VIDEO_VOD,
    id: 'fx-fight',
    category: 'Full fight',
    title: 'Faceoff Đức',
  },
];

/** Single-item list. */
export const VIDEO_LIST_SINGLE: readonly IFeaturedVideo[] = [VIDEO_VOD];

/** Empty list (no uploads). */
export const VIDEO_LIST_EMPTY: readonly IFeaturedVideo[] = [];

/** Search inputs for the library search box: padded/upper-case hit, no hit, blank. */
export const VIDEO_SEARCH_QUERIES = {
  paddedUpperCase: '  DOI DAU  ',
  noHit: 'không-có-kết-quả-nào',
  blank: '   ',
} as const;
