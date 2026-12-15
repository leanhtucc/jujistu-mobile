import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';

import type { TIconName } from '../atoms/icon';

export type TAnswerOptionSize = 'medium' | 'large';

export type TAnswerOptionState =
  | 'default'
  | 'focus'
  | 'selected'
  | 'success'
  | 'error'
  | 'warning'
  | 'disabled';

export interface IAnswerOptionProps {
  label: string;
  onPress?: () => void;
  size?: TAnswerOptionSize;
  state?: TAnswerOptionState;
  selected?: boolean;
  disabled?: boolean;
  icon?: TIconName;
  imageSource?: ImageSourcePropType;
  imageAccessibilityLabel?: string;
  alignText?: 'left' | 'center';
  numberOfLines?: number;
  opacity?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
