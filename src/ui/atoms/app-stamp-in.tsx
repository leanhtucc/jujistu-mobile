import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { motionDuration } from '@jujistu/shared/theme';

export interface IStampInProps {
  readonly children: React.ReactNode;
  /** Độ trễ trước khi con dấu đáp xuống, tính bằng mili giây. */
  readonly delay?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

const START_SCALE = 1.9;
const START_ROTATION_DEG = -15;

/**
 * Đáp child xuống như con dấu cao su: bắt đầu to và nghiêng, sau đó bật về vị
 * trí nghỉ bằng spring. Design system cho phép overshoot ở đây.
 * Khi bật "reduce motion", child hiện ra ngay không animation.
 */
export function AppStampIn({
  children,
  delay = 0,
  style,
  testID = 'app-stamp-in',
}: IStampInProps) {
  const progress = useRef(new Animated.Value(0)).current;

  // Chạy animation sau khi biết người dùng có bật reduce motion hay không;
  // cleanup huỷ animation và bỏ qua kết quả async nếu component đã unmount
  useEffect(() => {
    let cancelled = false;
    let animation: Animated.CompositeAnimation | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduceMotion => {
        if (cancelled) {
          return;
        }
        if (reduceMotion) {
          progress.setValue(1);
          return;
        }
        animation = Animated.sequence([
          Animated.delay(delay),
          Animated.spring(progress, {
            bounciness: 12,
            speed: 14,
            toValue: 1,
            useNativeDriver: true,
          }),
        ]);
        animation.start();
      })
      .catch(() => progress.setValue(1));

    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [delay, progress]);

  // Opacity hiện nhanh ở 25% đầu; scale và góc xoay nội suy từ trạng thái "to và nghiêng" về 1 và 0
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({
            inputRange: [0, 0.25, 1],
            outputRange: [0, 1, 1],
            extrapolate: 'clamp',
          }),
          transform: [
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [START_SCALE, 1],
              }),
            },
            {
              rotate: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [`${START_ROTATION_DEG}deg`, '0deg'],
              }),
            },
          ],
        },
      ]}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/** Thời lượng dự kiến của hiệu ứng con dấu, dành cho nơi cần xếp thứ tự UI. */
export const STAMP_IN_DURATION_MS = motionDuration.sweep;
