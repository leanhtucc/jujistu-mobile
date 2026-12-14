import type { ImageSourcePropType } from 'react-native';

export type VideoCategory =
  | 'all'
  | 'news'
  | 'faceoff'
  | 'highlight'
  | 'full-fight';

export interface FeaturedVideo {
  readonly id: string;
  readonly category: Exclude<VideoCategory, 'all'>;
  readonly title: string;
  readonly publishedAt: string;
  /** Thời lượng đã định dạng sẵn để hiển thị, ví dụ `2:50`. */
  readonly durationLabel: string;
  readonly channelName: string;
  readonly thumbnail: ImageSourcePropType;
  /** URL file video mà player phát. */
  readonly mediaUri: string;
}
