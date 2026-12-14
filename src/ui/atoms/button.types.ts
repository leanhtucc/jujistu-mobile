import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { IconName } from './icon';

export type ButtonVariant = 'primary' | 'secondaryDark' | 'secondaryLight';

export type ButtonAppearance = 'filled' | 'outline' | 'ghost' | 'soft';

export type ButtonSize = 'lg' | 'md' | 'sm';

export type ButtonIconPosition = 'leading' | 'trailing';

export interface ButtonProps {
  label: string;
  variant?: ButtonVariant;
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  icon?: IconName;
  iconPosition?: ButtonIconPosition;
  disabled?: boolean;
  loading?: boolean;
  /**
   * Kết thúc nút primary bằng đoạn thanh cấp đai màu tối (hai vạch và một mũi
   * tên), giống đầu đai. Chỉ áp dụng cho nút primary dạng filled.
   */
  beltTip?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  containerStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}
