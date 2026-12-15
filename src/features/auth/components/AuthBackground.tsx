import { createLogger } from '@jujistu/shared/logger/logger';
import React, {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useState,
} from 'react';
import { Image, StyleSheet, View } from 'react-native';

const background = require('../../../../assets/image/backgrounds/bg_login.png');
const log = createLogger('AuthBackground');

type TAuthBackgroundProps = PropsWithChildren<{
  dimmed?: boolean;
  onReady?: () => void;
}>;

/**
 * Nền toàn màn hình dùng chung cho các màn auth; `dimmed` làm tối nền khi có form.
 * Gọi `onReady` khi ảnh đã tải xong (hoặc lỗi) và layout đã đo, để splash khởi động (ADR-0009) ẩn không bị chớp.
 */
export function AuthBackground({
  children,
  dimmed = false,
  onReady,
}: TAuthBackgroundProps) {
  // Nền "ổn định" khi ảnh đã load hoặc load lỗi; hasLayout khi View đã đo xong
  const [backgroundSettled, setBackgroundSettled] = useState(false);
  const [hasLayout, setHasLayout] = useState(false);

  // Báo sẵn sàng đúng một lúc khi cả ảnh lẫn layout đều xong
  useEffect(() => {
    if (backgroundSettled && hasLayout) {
      onReady?.();
    }
  }, [backgroundSettled, hasLayout, onReady]);

  // Ảnh lỗi vẫn coi là đã xong để splash không bị treo mãi
  const handleImageError = useCallback(() => {
    log.error('Authentication background failed to load');
    setBackgroundSettled(true);
  }, []);

  return (
    <View onLayout={() => setHasLayout(true)} style={styles.background}>
      <Image
        accessibilityIgnoresInvertColors
        fadeDuration={0}
        onError={handleImageError}
        onLoad={() => setBackgroundSettled(true)}
        resizeMode="contain"
        source={background}
        style={styles.image}
      />
      {dimmed ? <View pointerEvents="none" style={styles.dim} /> : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: '#000000',
    flex: 1,
  },
  content: {
    flex: 1,
  },
  dim: {
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  image: {
    bottom: 0,
    height: '100%',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    width: '100%',
  },
});
