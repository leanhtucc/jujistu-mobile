/**
 * Hook điểm trực tiếp của một trận: giữ điểm mới nhất và quyết định lúc nào nối, lúc nào ngắt.
 * Luồng: MatchScoreScreen -> useMatchScore (file này) -> match-score-service.
 * Không làm ở đây: mở socket và đọc dữ liệu server (service), vẽ điểm (screen).
 */
import { useScreenActive } from '@jujistu/shared/hooks/use-screen-active';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import {
  getMatchScoreApi,
  watchMatchScore,
} from '../services/match-score-service';
import type { IMatchScore } from '../types/tournament.types';

export interface IUseMatchScoreResult {
  /** Bảng điểm mới nhất; null khi chưa tải xong lần đầu. */
  readonly score: IMatchScore | null;
  /** True khi điểm đang tự cập nhật; false khi chưa nối hoặc đang nối lại. */
  readonly isLive: boolean;
  /** Trận không có hoặc giải đang bị ẩn. */
  readonly isUnavailable: boolean;
}

/** False khi người dùng chuyển sang app khác hoặc tắt màn hình. */
function useIsAppOpen(): boolean {
  const [isAppOpen, setIsAppOpen] = useState(
    AppState.currentState !== 'background',
  );
  useEffect(() => {
    // lắng nghe sự kiện app chuyển sang background hoặc foreground, cập nhật state
    const subscription = AppState.addEventListener('change', state =>
      setIsAppOpen(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);
  return isAppOpen;
}

/** Chọn bản mới hơn theo `updatedAt`, vì bản cũ có thể tới sau khi mạng chậm. */
function pickNewer(
  current: IMatchScore | null,
  next: IMatchScore,
): IMatchScore {
  const isOlder =
    current !== null && (next.updatedAt ?? '') < (current.updatedAt ?? '');
  return isOlder ? current : next;
}

/** Điểm trực tiếp của một trận; tự ngắt khi màn bị che hoặc app bị ẩn, hiện lại thì tự nối. */
export function useMatchScore(matchId: number): IUseMatchScoreResult {
  // BƯỚC 1: ba điều màn hình cần biết
  const [score, setScore] = useState<IMatchScore | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [isUnavailable, setIsUnavailable] = useState(false);

  // BƯỚC 2: chỉ xem điểm khi người dùng đang nhìn thấy màn này
  const isScreenActive = useScreenActive();
  const isAppOpen = useIsAppOpen();
  const shouldWatch = isScreenActive && isAppOpen;

  useEffect(() => {
    if (!shouldWatch) {
      return undefined;
    }
    setIsUnavailable(false);
    const showScore = (next: IMatchScore) =>
      setScore(current => pickNewer(current, next));

    // BƯỚC 3: hỏi điểm một lần, để mạng chặn socket vẫn thấy điểm. Lỗi thì bỏ qua vì socket cũng trả điểm
    const request = new AbortController();
    getMatchScoreApi(matchId, request.signal)
      .then(showScore)
      .catch(() => undefined);

    // BƯỚC 4: theo dõi để nhận điểm mới
    const stopWatching = watchMatchScore(matchId, {
      onScore: showScore,
      onLiveChange: setIsLive,
      onUnavailable: () => setIsUnavailable(true),
    });

    // BƯỚC 5: rời màn, bị che hoặc ẩn app thì React gọi hàm này để dọn
    return () => {
      request.abort();
      stopWatching();
      setIsLive(false);
    };
  }, [matchId, shouldWatch]);

  return { score, isLive, isUnavailable };
}
