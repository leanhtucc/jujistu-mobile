import type { StyleProp, ViewStyle } from 'react-native';

export type TOtpFieldSize = 'sm' | 'md' | 'lg';
export type TOtpFieldStatus = 'neutral' | 'error';

export interface IOtpFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  digitCount?: number;
  size?: TOtpFieldSize;
  status?: TOtpFieldStatus;
  disabled?: boolean;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
}
