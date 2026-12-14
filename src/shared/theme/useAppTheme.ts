import { useColorScheme } from 'react-native';

import { darkColors, lightColors } from './colors';

/** Trả về bảng màu theo chế độ sáng/tối của hệ thống, kèm `isDark` và kiểu status bar. */
export function useAppTheme() {
  const isDark = useColorScheme() === 'dark';

  return {
    colors: isDark ? darkColors : lightColors,
    isDark,
    statusBarStyle: isDark ? 'light-content' : 'dark-content',
  } as const;
}
