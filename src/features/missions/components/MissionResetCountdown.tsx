/**
 * Đồng hồ đếm ngược tới lúc nhiệm vụ làm mới.
 * Tách khỏi useMissions để mỗi giây chỉ dòng chữ này render lại, không phải cả màn Nhiệm vụ.
 */
import { useScreenActive } from '@jujistu/shared/hooks/use-screen-active';
import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { formatCountdown } from '../data/mission-selectors';

export interface IMissionResetCountdownProps {
  /** Mốc làm mới (epoch ms) từ server; null khi chưa tải xong. */
  readonly resetsAt: number | null;
}

/** Thời gian còn lại dạng `HH:MM:SS`, tính từ đồng hồ thật nên hiện lại vẫn đúng giờ. */
export function MissionResetCountdown({
  resetsAt,
}: IMissionResetCountdownProps) {
  const active = useScreenActive();
  const [now, setNow] = useState(() => Date.now());

  // Chỉ chạy khi màn đang hiện; vừa hiện lại thì cập nhật ngay, không đợi hết một giây
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [active]);

  return (
    <Text style={styles.time}>
      {formatCountdown(resetsAt === null ? 0 : (resetsAt - now) / 1000)}
    </Text>
  );
}

const styles = StyleSheet.create({
  time: { ...dsTypography.counter, color: semanticColors.text.secondary },
});
