/**
 * Điều phối màn loading lúc khởi động theo ADR-0009: RootNavigator -> useStartupReadiness (file này).
 * Giữ overlay cho tới khi đủ 5 tín hiệu sẵn sàng rồi mới fade; không biết gì về auth hay route.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

// Thời gian tối thiểu màn loading hiển thị trước khi mờ dần (yêu cầu UX của ADR-0009)
export const MIN_LOADING_VISIBLE_MS = 4000;

// Thời gian hiệu ứng mờ dần khi tắt overlay; chỉ là chuyển cảnh, không phải chờ khởi tạo
const FADE_OUT_MS = 240;

export interface IStartupReadiness {
  /** true khi overlay đã mờ hết; lúc đó RootNavigator gỡ overlay khỏi cây. */
  readonly isComplete: boolean;
  readonly overlayOpacity: Animated.Value;
  /** Màn loading đã vẽ xong; từ lúc này mới đếm MIN_LOADING_VISIBLE_MS. */
  readonly onLoadingReady: () => void;
  readonly onNavigationReady: () => void;
  /** Màn đích (Home) đã vẽ xong nền và nội dung quan trọng. */
  readonly onDestinationReady: () => void;
}

/**
 * Gom 5 tín hiệu khởi động (auth, màn loading, navigation, màn đích, thời gian tối thiểu)
 * và chạy fade overlay đúng một lần khi tất cả đều sẵn sàng.
 */
export function useStartupReadiness(authReady: boolean): IStartupReadiness {
  // Các cờ sẵn sàng; tín hiệu auth do nơi gọi truyền vào
  const [loadingReady, setLoadingReady] = useState(false);
  const [minimumVisibleElapsed, setMinimumVisibleElapsed] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);
  const [destinationReady, setDestinationReady] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const transitionStartedRef = useRef(false);

  const onLoadingReady = useCallback(() => setLoadingReady(true), []);
  const onNavigationReady = useCallback(() => setNavigationReady(true), []);
  const onDestinationReady = useCallback(() => setDestinationReady(true), []);

  // Bắt đầu đếm thời gian hiển thị tối thiểu khi màn loading đã sẵn sàng
  useEffect(() => {
    if (!loadingReady) {
      return;
    }

    const timer = setTimeout(() => {
      setMinimumVisibleElapsed(true);
    }, MIN_LOADING_VISIBLE_MS);

    return () => clearTimeout(timer);
  }, [loadingReady]);

  // Đủ cả 5 tín hiệu thì mờ dần overlay
  useEffect(() => {
    const canTransition =
      !isComplete &&
      authReady &&
      loadingReady &&
      minimumVisibleElapsed &&
      navigationReady &&
      destinationReady;

    if (!canTransition || transitionStartedRef.current) {
      return;
    }

    // Đánh dấu đã bắt đầu để effect chạy lại không tạo animation thứ hai
    transitionStartedRef.current = true;

    const transition = Animated.timing(overlayOpacity, {
      duration: FADE_OUT_MS,
      easing: Easing.out(Easing.cubic),
      toValue: 0,
      useNativeDriver: true,
    });

    transition.start(({ finished }) => {
      // Animation bị dừng giữa chừng thì mở khoá để effect có thể chạy lại
      if (finished) {
        setIsComplete(true);
      } else {
        transitionStartedRef.current = false;
      }
    });

    return () => transition.stop();
  }, [
    authReady,
    destinationReady,
    isComplete,
    loadingReady,
    minimumVisibleElapsed,
    navigationReady,
    overlayOpacity,
  ]);

  return {
    isComplete,
    overlayOpacity,
    onLoadingReady,
    onNavigationReady,
    onDestinationReady,
  };
}
