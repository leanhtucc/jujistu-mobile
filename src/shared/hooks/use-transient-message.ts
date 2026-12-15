import { useCallback, useEffect, useRef, useState } from 'react';

export interface ITransientMessage {
  /** Nội dung hiện tại, hoặc `null` khi đã hết thời gian hiển thị. */
  readonly message: string | null;
  readonly show: (message: string) => void;
}

/**
 * Giữ một thông điệp tồn tại ngắn (nội dung toast). Hiện thông điệp mới sẽ đặt lại timer;
 * timer được huỷ khi unmount để không chạy trễ.
 */
export function useTransientMessage(durationMs = 2400): ITransientMessage {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Huỷ timer còn treo khi component unmount
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  // Hiện thông điệp mới: huỷ timer cũ, đặt message, rồi hẹn xoá sau durationMs
  const show = useCallback(
    (next: string) => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
      setMessage(next);
      timer.current = setTimeout(() => setMessage(null), durationMs);
    },
    [durationMs],
  );

  return { message, show };
}
