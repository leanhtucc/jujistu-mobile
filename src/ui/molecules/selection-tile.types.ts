import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';

import type { TIconName } from '../atoms/icon';

export type TSelectionTileState =
  | 'default'
  | 'focus'
  | 'selected'
  | 'success'
  | 'error'
  | 'warning'
  | 'disabled';

export type TSelectionTileTitleWeight = 'medium' | 'semibold';

export interface ISelectionTileProps {
  title: string;
  description?: string;
  badge?: string;
  info?: string;
  checked?: boolean;
  selected?: boolean;
  state?: TSelectionTileState;
  titleWeight?: TSelectionTileTitleWeight;
  icon?: TIconName;
  image?: ImageSourcePropType;
  showTrailingIcon?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
