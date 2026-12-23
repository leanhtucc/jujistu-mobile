import { semanticColors } from '@jujistu/shared/theme';
import { AppHeroGlow } from '@jujistu/ui';
import React, { type PropsWithChildren, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

type TAuthBackgroundProps = PropsWithChildren<{
  dimmed?: boolean;
  onReady?: () => void;
}>;

/**
 * Nền toàn màn hình dùng chung cho các màn auth; `dimmed` làm tối nền khi có form.
 * Nền là hình vẽ nên không phải chờ tải; `onReady` gọi khi đã đo layout để splash khởi động (ADR-0009) ẩn không bị chớp.
 */
export function AuthBackground({
  children,
  dimmed = false,
  onReady,
}: TAuthBackgroundProps) {
  const [hasLayout, setHasLayout] = useState(false);

  useEffect(() => {
    if (hasLayout) {
      onReady?.();
    }
  }, [hasLayout, onReady]);

  return (
    <View onLayout={() => setHasLayout(true)} style={styles.background}>
      <AppHeroGlow ribbons="sweep" />
      {dimmed ? <View pointerEvents="none" style={styles.dim} /> : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: semanticColors.background.canvas,
    flex: 1,
  },
  content: {
    flex: 1,
  },
  dim: {
    backgroundColor: semanticColors.background.overlay,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
