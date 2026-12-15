import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { TIconName } from '../atoms/icon';

export type TTabSize = 'sm' | 'md' | 'lg';
export type TTabAppearance = 'filled' | 'soft';
export type TTabVariant = 'primary' | 'neutral';

export interface ITabProps {
  label: string;
  onPress?: () => void;
  selected?: boolean;
  size?: TTabSize;
  appearance?: TTabAppearance;
  variant?: TTabVariant;
  leadingIcon?: TIconName;
  trailingIcon?: TIconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
}
