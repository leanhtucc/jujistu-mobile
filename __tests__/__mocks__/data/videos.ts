/**
 * Video flow fixtures (test-only).
 * Flow: VideoLibraryScreen (search + category tabs -> list) -> VideoPlayerScreen ->
 * useVideoPlayback (load, progress, error, retry).
 * Covers: playable VOD, live stream, unplayable source, list / empty list, search inputs, and resume-position edge values fed to the progress handler.
 * Not here: the real catalogue (see `video-content.ts`). Fake data only.
 */
import type { IFeaturedVideo } from '@jujistu/features/videos/types/video.types';

const THUMBNAIL = { uri: 'https://example.test/videos/thumb.jpg' };

/** Playable on-demand video. */
export const VIDEO_VOD: IFeaturedVideo = {
  id: 'fx-vod',
  category: 'highlight',
  title: 'Đối đầu thử nghiệm',
  publishedAt: '5:30 PM January 1, 2026',
  durationLabel: '2:50',
  channelName: 'Kênh Thử Nghiệm',
  thumbnail: THUMBNAIL,
  mediaUri: 'https://example.test/videos/vod.mp4',
};

/** Live stream: HLS manifest and a LIVE duration label instead of a length. */
export const VIDEO_LIVE: IFeaturedVideo = {
  id: 'fx-live',
  category: 'full-fight',
  title: 'Trực tiếp chung kết thử nghiệm',
  publishedAt: '8:00 PM January 2, 2026',
  durationLabel: 'LIVE',
  channelName: 'Kênh Thử Nghiệm',
  thumbnail: THUMBNAIL,
  mediaUri: 'https://example.test/videos/live.m3u8',
};

/** Unplayable source: empty URI, used to drive the error / retry state. */
export const VIDEO_BROKEN_SOURCE: IFeaturedVideo = {
  ...VIDEO_VOD,
  id: 'fx-broken',
  title: 'Video hỏng nguồn',
  mediaUri: '',
};

/** Very long title and channel name, for truncation. */
export const VIDEO_LONG_TITLE: IFeaturedVideo = {
  ...VIDEO_VOD,
  id: 'fx-long',
  category: 'news',
  title:
    'Toàn cảnh giải vô địch Jujitsu Quốc gia mở rộng với hàng trăm vận động viên đến từ khắp các tỉnh thành trên cả nước',
  channelName: 'Kênh Truyền Hình Thể Thao Quốc Gia Việt Nam Thử Nghiệm',
};

/** One video per category, in tab order. */
export const VIDEO_LIST: readonly IFeaturedVideo[] = [
  VIDEO_VOD,
  VIDEO_LIVE,
  VIDEO_LONG_TITLE,
  { ...VIDEO_VOD, id: 'fx-faceoff', category: 'faceoff', title: 'Faceoff Đức' },
];

/** Single-item list. */
export const VIDEO_LIST_SINGLE: readonly IFeaturedVideo[] = [VIDEO_VOD];

/** Empty list (no uploads). */
export const VIDEO_LIST_EMPTY: readonly IFeaturedVideo[] = [];

/** Search inputs for the library search box: padded/upper-case hit, no hit, blank. */
export const VIDEO_SEARCH_QUERIES = {
  paddedUpperCase: '  FIERY  ',
  noHit: 'không-có-kết-quả-nào',
  blank: '   ',
} as const;

/** Duration values a player may report on load. */
export const PLAYBACK_DURATIONS = {
  vod: 170,
  /** Live streams report an infinite duration; the hook must store 0. */
  live: Number.POSITIVE_INFINITY,
  unknown: Number.NaN,
} as const;

/** Resume / progress positions in seconds, including values the hook must ignore. */
export const PLAYBACK_POSITIONS = {
  start: 0,
  middle: 85,
  atEnd: 170,
  /** Past the duration (stale resume point). */
  pastEnd: 9999,
  negative: -1,
  invalid: Number.NaN,
} as const;
