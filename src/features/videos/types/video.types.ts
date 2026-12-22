import type { ImageSourcePropType } from 'react-native';

export interface IFeaturedVideo {
  readonly id: string;
  /** Tên nhóm do ban tổ chức đặt, ví dụ `Highlight`; rỗng khi video chưa xếp nhóm. */
  readonly category: string;
  readonly title: string;
  /** Ngày đăng đã định dạng `DD/MM/YYYY`. */
  readonly publishedAt: string;
  readonly thumbnail: ImageSourcePropType;
  readonly youtubeId: string;
}
