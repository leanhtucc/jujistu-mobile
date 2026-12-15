import type { PropsWithChildren } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export type TTooltipDirection = 'top' | 'right' | 'bottom' | 'left';
export type TTooltipStyle = 'solid' | 'soft';

export interface ITooltipProps extends PropsWithChildren {
  text?: string;
  direction?: TTooltipDirection;
  styleVariant?: TTooltipStyle;
  visible?: boolean;
  numberOfLines?: number;
  bubbleStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
