/** Định dạng ngày `DD/MM/YYYY` theo giờ địa phương của thiết bị; chuỗi không hợp lệ trả về rỗng. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(
    date.getMonth() + 1,
  )}/${date.getFullYear()}`;
}
