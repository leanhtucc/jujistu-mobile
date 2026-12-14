import React, { useCallback, useState } from 'react';
import { Pressable, type PressableProps } from 'react-native';

/**
 * Pressable cho phép `style` là hàm của trạng thái pressed.
 *
 * NativeWind bọc `Pressable` và bỏ qua style dạng *hàm* trên thiết bị, khiến
 * mọi rule border, background, layout viết theo cách đó biến mất âm thầm.
 * Wrapper này tự resolve hàm rồi đưa style thường cho `Pressable`.
 */
export function AppPressable({
  style,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: PressableProps) {
  const [pressed, setPressed] = useState(false);

  // Theo dõi pressed qua onPressIn/onPressOut, vẫn chuyển tiếp callback gốc
  const handlePressIn = useCallback<NonNullable<PressableProps['onPressIn']>>(
    event => {
      setPressed(true);
      onPressIn?.(event);
    },
    [onPressIn],
  );
  const handlePressOut = useCallback<NonNullable<PressableProps['onPressOut']>>(
    event => {
      setPressed(false);
      onPressOut?.(event);
    },
    [onPressOut],
  );

  // Tự resolve style và children dạng hàm bằng state đã theo dõi
  const state = { pressed, hovered: false, focused: false };
  const resolvedStyle = typeof style === 'function' ? style(state) : style;
  const resolvedChildren =
    typeof children === 'function' ? children(state) : children;

  return (
    <Pressable
      {...rest}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={resolvedStyle}
    >
      {resolvedChildren}
    </Pressable>
  );
}
