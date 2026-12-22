const DAY_LABELS = [
  'CHỦ NHẬT',
  'THỨ HAI',
  'THỨ BA',
  'THỨ TƯ',
  'THỨ NĂM',
  'THỨ SÁU',
  'THỨ BẢY',
] as const;

/**
 * Ngày của buổi thi mô phỏng, tính từ thứ Bảy kế tiếp (luôn sau hôm nay) để vé mẫu không bị quá hạn.
 * shortcut: chỉ dùng cho dữ liệu vé mô phỏng, bỏ khi có API bán vé.
 */
export function upcomingSessionDay(offset: number, now: Date = new Date()) {
  const daysToSaturday = 6 - now.getDay() || 7;
  const day = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysToSaturday + offset,
  );
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    date: `${pad(day.getDate())}/${pad(day.getMonth() + 1)}`,
    dayOfWeek: DAY_LABELS[day.getDay()],
  };
}
