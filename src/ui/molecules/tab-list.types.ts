import type { StyleProp, ViewStyle } from 'react-native';

import type { TIconName } from '../atoms/icon';
import type { TTabAppearance, TTabSize, TTabVariant } from './tab.types';

export interface ITabListItem<Key extends string = string> {
  key: Key;
  label: string;
  leadingIcon?: TIconName;
  trailingIcon?: TIconName;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export interface ITabListProps<Key extends string = string> {
  items: Array<ITabListItem<Key>>;
  activeKey: Key;
  onTabPress: (key: Key) => void;
  size?: TTabSize;
  appearance?: TTabAppearance;
  variant?: TTabVariant;
  scrollable?: boolean;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  tabStyle?: StyleProp<ViewStyle>;
  testID?: string;
}
