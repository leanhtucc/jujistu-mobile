import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { TIconName } from './icon';

export type TButtonVariant = 'primary' | 'secondaryDark' | 'secondaryLight';

export type TButtonAppearance = 'filled' | 'outline' | 'ghost' | 'soft';

export type TButtonSize = 'lg' | 'md' | 'sm';

export type TButtonIconPosition = 'leading' | 'trailing';

export interface IButtonProps {
  label: string;
  variant?: TButtonVariant;
  appearance?: TButtonAppearance;
  size?: TButtonSize;
  icon?: TIconName;
  iconPosition?: TButtonIconPosition;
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
