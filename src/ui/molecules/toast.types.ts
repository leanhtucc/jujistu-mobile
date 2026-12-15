import type { StyleProp, ViewStyle } from 'react-native';

import type { TIconName } from '../atoms/icon';

export type TToastStatus =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'information'
  | 'error';

export type TToastStyleVariant = 'style1' | 'style2' | 'inline' | 'push';

export interface IToastProps {
  message: string;
  title?: string;
  status?: TToastStatus;
  styleVariant?: TToastStyleVariant;
  visible?: boolean;
  icon?: TIconName;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
