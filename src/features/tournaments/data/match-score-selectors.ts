/** Hàm thuần tính số liệu cho màn điểm của một trận; không gọi API, không giữ state. */
import type {
  ICornerScore,
  IJudgeScore,
  IMatchResult,
} from '../types/tournament.types';

/** Cộng một loại điểm (`win`, `tech`, `pen`) của một góc trên các phiếu đã cho. */
export function sumCorner(
  judges: readonly IJudgeScore[],
  corner: 'red' | 'blue',
  field: keyof ICornerScore,
): number {
  return judges.reduce((total, judge) => total + judge[corner][field], 0);
}

// Cách thắng bàn trọng tài chọn khi chốt trận
const RESULT_TYPE_LABELS: Record<string, string> = {
  KO: 'KO',
  TKO: 'TKO',
  SUBMISSION: 'Khoá siết',
  DECISION: 'Thắng điểm',
  WALKOVER: 'Đối thủ bỏ cuộc',
};

/** Cách thắng, ví dụ `TKO · Hiệp 2`; chuỗi rỗng khi server không cho biết. */
export function getResultLabel({
  resultType,
  finishRound,
}: IMatchResult): string {
  // Chỉ KO, TKO, khoá siết mới kết thúc giữa chừng nên mới cần nói ở hiệp nào
  const endedEarly = ['KO', 'TKO', 'SUBMISSION'].includes(resultType);
  return [
    RESULT_TYPE_LABELS[resultType],
    endedEarly && finishRound !== null ? `Hiệp ${finishRound}` : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
}
