import type { StyleProp, TextInputProps, ViewStyle } from 'react-native';

import type { TIconName } from './icon';

export type TInputFieldSize = 'sm' | 'md' | 'lg';
export type TInputFieldStatus = 'neutral' | 'error';

export interface IInputFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  size?: TInputFieldSize;
  status?: TInputFieldStatus;
  error?: boolean;
  disabled?: boolean;
  secureTextEntry?: boolean;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  autoComplete?: TextInputProps['autoComplete'];
  accessibilityLabel?: string;
  autoFocus?: boolean;
  returnKeyType?: TextInputProps['returnKeyType'];
  onSubmitEditing?: () => void;
  onBlur?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  leadingIcon?: TIconName;
}
