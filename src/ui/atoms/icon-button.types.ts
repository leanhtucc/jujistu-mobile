import type { StyleProp, ViewStyle } from 'react-native';

import type { TButtonAppearance, TButtonVariant } from './button.types';
import type { TIconName } from './icon';

export type TIconButtonSize = 'sm' | 'md' | 'lg';

export interface IIconButtonProps {
  icon: TIconName;
  accessibilityLabel: string;
  onPress: () => void;
  size?: TIconButtonSize;
  variant?: TButtonVariant;
  appearance?: TButtonAppearance;
  disabled?: boolean;
  loading?: boolean;
  /** `pill` bo tròn hoàn toàn nút, theo chuẩn icon button của design system. */
  shape?: 'square' | 'pill';
  containerStyle?: StyleProp<ViewStyle>;
}
