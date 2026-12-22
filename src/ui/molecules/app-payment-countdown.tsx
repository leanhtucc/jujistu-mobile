import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

/** Số giây còn lại tới khi đơn hết hạn; cập nhật mỗi giây. */
function useSecondsLeft(expiresAt: string): number {
  const target = Date.parse(expiresAt);
  const calc = () =>
    Number.isNaN(target)
      ? 0
      : Math.max(0, Math.ceil((target - Date.now()) / 1000));
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);
  return left;
}

/** Dòng đếm ngược "thời gian còn lại để thanh toán" cho đơn chưa trả. */
export function AppPaymentCountdown({
  expiresAt,
  align = 'center',
}: {
  readonly expiresAt: string;
  readonly align?: 'center' | 'left';
}) {
  // Đổi số giây còn lại sang mm:ss
  const left = useSecondsLeft(expiresAt);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <Text
      accessibilityLabel={
        left > 0
          ? `Còn ${mm} phút ${ss} giây để thanh toán`
          : 'Đơn đã hết hạn thanh toán'
      }
      style={[styles.note, { textAlign: align }]}
      testID="payment-countdown"
    >
      {left > 0 ? `Còn ${mm}:${ss} để thanh toán` : 'Đơn đã hết hạn thanh toán'}
    </Text>
  );
}

const styles = StyleSheet.create({
  note: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
});
