import { useEffect, useState } from 'react';

/**
 * Trả lại `value` sau khi nó đứng yên đủ `delayMs`.
 * Dùng cho ô tìm kiếm gọi server: gõ liền "duc anh" chỉ gọi một lần, không gọi theo từng phím.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [settled, setSettled] = useState(value);

  // Mỗi lần value đổi thì huỷ hẹn giờ cũ rồi hẹn lại từ đầu
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs, value]);

  return settled;
}
