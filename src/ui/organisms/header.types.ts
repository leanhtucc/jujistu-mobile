import type { TIconName } from '../atoms/icon';

export type THeaderBackground = 'solid' | 'transparent';

export interface IHeaderAction {
  icon: TIconName;
  onPress: () => void;
  accessibilityLabel: string;
}

export interface IHeaderProps {
  title: string;

  onBackPress: () => void;
  backAccessibilityLabel: string;

  background?: THeaderBackground;

  trailingAction?: IHeaderAction;
}
