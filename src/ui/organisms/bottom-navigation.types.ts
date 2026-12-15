import type { ImageSourcePropType } from 'react-native';

import type { TIconName } from '../atoms/icon/icon.types';

/**
 * Nguồn ảnh PNG đã kiểm duyệt, kèm kích thước render logic chính xác theo Figma.
 * Kích thước này là của ẢNH hiển thị trong slot icon cố định 36×36,
 * KHÔNG phải kích thước slot ngoài.
 *
 * @deprecated Nên dùng IBottomNavigationIconNameSource (đường SVG/AppIcon).
 * Giữ lại để tương thích ngược trong thời gian chuyển từ PNG sang SVG.
 */
export interface IBottomNavigationImageSource {
  readonly source: ImageSourcePropType;
  /** Chiều rộng render logic của ảnh (theo node Figma). */
  readonly width: number;
  /** Chiều cao render logic của ảnh (theo node Figma). */
  readonly height: number;
}

/**
 * Slot icon dạng SVG/AppIcon: dùng glyph TIconName đã đăng ký, vẽ bằng
 * AppIcon trong slot icon cố định 36×36.
 *
 * `size` ghi đè kích thước glyph trong slot (mặc định 28).
 * `color` ghi đè màu tô của glyph MONOCHROME_VECTOR.
 * Glyph FIXED_VISUAL (ảnh raster nhúng) bỏ qua `color`.
 */
export interface IBottomNavigationIconNameSource {
  readonly iconName: TIconName;
  /** Kích thước render (pixel logic) trong slot 36×36. Mặc định 28. */
  readonly size?: number;
  /**
   * Màu tô truyền cho glyph MONOCHROME_VECTOR.
   * Glyph FIXED_VISUAL bỏ qua giá trị này.
   */
  readonly color?: string;
}

/**
 * Discriminated union: slot ảnh PNG kiểu cũ hoặc slot SVG/AppIcon mới,
 * phân biệt bằng việc có `iconName` hay `source`.
 */
export type TBottomNavigationIconSlot =
  | IBottomNavigationImageSource
  | IBottomNavigationIconNameSource;

/**
 * Dữ liệu của một tab trong Bottom Navigation.
 * Không phụ thuộc điều hướng: không chứa route, màn hình hay component.
 */
export interface IBottomNavigationItemData<Key extends string = string> {
  readonly key: Key;
  readonly label: string;
  readonly activeIcon: TBottomNavigationIconSlot;
  readonly inactiveIcon: TBottomNavigationIconSlot;
  /** Không có thì dùng `label`. */
  readonly accessibilityLabel?: string;
}

/** Props của AppBottomNavigation, component điều khiển từ ngoài và dựng từ dữ liệu. */
export interface IAppBottomNavigationProps<Key extends string = string> {
  readonly items: ReadonlyArray<IBottomNavigationItemData<Key>>;
  readonly activeKey: Key;
  readonly onItemPress: (key: Key) => void;
}
