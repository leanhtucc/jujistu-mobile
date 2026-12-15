import type { IBottomNavigationIconNameSource } from '@jujistu/ui';

/** Hai trạng thái hiển thị (active, inactive) của một tab, dùng slot icon SVG/AppIcon. */
export interface IProductTabIconAsset {
  readonly active: IBottomNavigationIconNameSource;
  readonly inactive: IBottomNavigationIconNameSource;
}

/** Key asset của các tab ở thanh điều hướng dưới; đây là định danh asset, không phải tên route. */
export type TTabIconAssetKey =
  | 'home'
  | 'tournament'
  | 'shop'
  | 'athletes'
  | 'mission'
  | 'friends';

// Màu xám của icon tab inactive, trùng màu chữ inactive (#7D7F84)
const INACTIVE_COLOR = '#7D7F84';

/**
 * Cấu hình icon tĩnh của thanh điều hướng dưới: mỗi tab có glyph AppIcon active/inactive
 * và kích thước logic lấy từ Figma NwZDju5WlLK9Ltxd7nYLnt.
 * Bottom nav chỉ dùng AppIcon dạng SVG; asset PNG cũ đã bị xoá.
 */
export const TAB_ICON_ASSETS: Readonly<
  Record<TTabIconAssetKey, IProductTabIconAsset>
> = {
  home: {
    active: { iconName: 'houseFill', size: 24, color: '#FFFFFF' },
    inactive: { iconName: 'house', size: 24, color: INACTIVE_COLOR },
  },
  shop: {
    active: { iconName: 'storefrontFill', size: 24, color: '#FFFFFF' },
    inactive: { iconName: 'storefront', size: 24, color: INACTIVE_COLOR },
  },
  tournament: {
    active: { iconName: 'trophyFill', size: 24, color: '#FFFFFF' },
    inactive: { iconName: 'trophy', size: 24, color: INACTIVE_COLOR },
  },
  athletes: {
    active: { iconName: 'pathFill', size: 24, color: '#FFFFFF' },
    inactive: { iconName: 'path', size: 24, color: INACTIVE_COLOR },
  },
  mission: {
    active: { iconName: 'targetFill', size: 24, color: '#FFFFFF' },
    inactive: { iconName: 'target', size: 24, color: INACTIVE_COLOR },
  },
  friends: {
    active: { iconName: 'usersThree', size: 24, color: '#FFFFFF' },
    inactive: { iconName: 'usersThree', size: 24, color: INACTIVE_COLOR },
  },
} as const;
