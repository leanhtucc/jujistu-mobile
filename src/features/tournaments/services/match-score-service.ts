/**
 * Service điểm trực tiếp của một trận: đọc điểm hiện tại qua HTTP và nhận điểm mới qua Socket.IO.
 * Luồng: MatchScoreScreen -> useMatchScore -> service này -> scoring service. Kênh công khai, không gửi token.
 * Không làm ở đây: giữ điểm đang hiện, bỏ bản cũ tới muộn, ngắt nối theo vòng đời màn (hook).
 */
import { createLogger } from '@jujistu/shared/logger/logger';
import {
  apiRequest,
  getApiBaseUrl,
  SCORING_API_PATHS,
} from '@jujistu/shared/services/api';
import { io } from 'socket.io-client';

import type {
  ICornerScore,
  IMatchCornerInfo,
  IMatchScore,
  TMatchScoreStatus,
} from '../types/tournament.types';

const log = createLogger('MatchScore');

type TWire = Record<string, unknown>;

/** Quá thời gian này mà server chưa trả lời lệnh `watch` thì coi như hỏng và gửi lại. */
const WATCH_TIMEOUT_MS = 10_000;
const WATCH_RETRY_MS = 3_000;

const STATUSES: readonly TMatchScoreStatus[] = ['waiting', 'live', 'finished'];

const record = (value: unknown): TWire =>
  typeof value === 'object' && value !== null ? (value as TWire) : {};
const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

/** Danh sách hiệp hoặc giám định; sai khuôn thì ném lỗi, không coi là rỗng vì sẽ xoá điểm đang hiện. */
function list(value: unknown): readonly TWire[] {
  if (!Array.isArray(value)) {
    throw new Error('Malformed match score: expected a list.');
  }
  return value.map(record);
}

/** Một con số điểm; sai khuôn thì ném lỗi, không đổi thành 0 vì 0 là điểm hợp lệ. */
function num(value: unknown): number {
  if (typeof value !== 'number') {
    throw new Error('Malformed match score: expected a number.');
  }
  return value;
}

function parseCorner(value: unknown): ICornerScore {
  const { tech, win, pen, fin } = record(value);
  return { tech: num(tech), win: num(win), pen: num(pen), fin: num(fin) };
}

function parseCornerInfo(value: unknown): IMatchCornerInfo {
  const { name, club } = record(value);
  return { name: text(name), club: text(club) };
}

/** Đổi bảng điểm server gửi (HTTP, ack và sự kiện `score` cùng một khuôn) thành `IMatchScore`. */
export function parseMatchScore(value: unknown): IMatchScore {
  // Sai mã trận hoặc trạng thái thì không thể hiện đúng, nên báo lỗi thay vì đoán
  const data = record(value);
  const status = STATUSES.find(item => item === data.status);
  if (typeof data.matchId !== 'number' || !status) {
    throw new Error('Malformed match score.');
  }

  const match = data.match ? record(data.match) : null;
  const { winCorner, resultType, finishRound } = record(data.result);
  return {
    matchId: data.matchId,
    status,
    match: match && {
      category: text(match.category),
      round: text(match.round),
      red: parseCornerInfo(match.red),
      blue: parseCornerInfo(match.blue),
    },
    rounds: list(data.rounds).map(round => ({
      round: num(round.round),
      judges: list(round.judges).map(judge => ({
        judge: text(judge.judge),
        approved: judge.approved === true,
        red: parseCorner(judge.red),
        blue: parseCorner(judge.blue),
      })),
    })),
    result:
      winCorner === 'RED' || winCorner === 'BLUE'
        ? {
            winCorner,
            resultType: text(resultType),
            finishRound: typeof finishRound === 'number' ? finishRound : null,
          }
        : null,
    updatedAt: text(data.updatedAt) || null,
  };
}

/** Điểm hiện tại của một trận; trận không có hoặc giải đang ẩn thì ném `NotFoundError`. */
export async function getMatchScoreApi(
  matchId: number,
  signal?: AbortSignal,
): Promise<IMatchScore> {
  return parseMatchScore(
    await apiRequest<unknown>(SCORING_API_PATHS.matchScore(matchId), {
      method: 'GET',
      signal,
      skipAuth: true,
    }),
  );
}

export interface IMatchScoreHandlers {
  /** Trọn bảng điểm mới nhất, gọi ngay khi vào xem và mỗi lần bàn trọng tài đổi điểm. */
  readonly onScore: (score: IMatchScore) => void;
  /** True khi đang nhận điểm trực tiếp, false khi mất nối (thư viện tự nối lại). */
  readonly onLiveChange: (isLive: boolean) => void;
  /** Trận không còn công khai: đã dừng hẳn, không thử lại. */
  readonly onUnavailable: () => void;
}

/** Đọc bảng điểm server đẩy về; sai khuôn thì ghi log và trả null, vì ném lỗi ở đây sẽ làm văng app. */
function readScore(value: unknown): IMatchScore | null {
  try {
    return parseMatchScore(value);
  } catch (error) {
    log.warn('Bỏ qua bảng điểm sai khuôn', error);
    return null;
  }
}

/** Việc app phải làm sau khi server trả lời lệnh `watch`. */
type TWatchAnswer = 'show-score' | 'try-again' | 'unavailable';

// Server trả lời lệnh `watch` theo một trong hai khuôn:
// Được:       { ok: true, score: {
//               matchId: 491,
//               status: 'live',       (waiting | live | finished)
//               match: { red: { name, club }, blue: { name, club }, ... },
//               rounds: [...],        (điểm từng hiệp, từng giám định)
//               result: null,         (có người thắng khi trận đã chốt)
//               updatedAt: '2026-12-24T...' } }
// Không được: { ok: false, code: 'MATCH_NOT_FOUND' }
/** Đọc câu trả lời của lệnh `watch`; `error` có giá trị khi chờ quá lâu mà server không trả lời. */
function readWatchAnswer(error: Error | null, answer: TWire): TWatchAnswer {
  if (error || answer.code === 'SCORE_UNAVAILABLE') {
    return 'try-again';
  }
  return answer.ok === true ? 'show-score' : 'unavailable';
}

/** Mở socket theo dõi điểm một trận; trả về hàm dừng, gọi khi rời màn. */
export function watchMatchScore(
  matchId: number,
  { onLiveChange, onScore, onUnavailable }: IMatchScoreHandlers,
): () => void {
  // BƯỚC 1: mở kết nối. Backend chỉ nhận websocket
  const socket = io(getApiBaseUrl(), {
    path: SCORING_API_PATHS.socket,
    transports: ['websocket'],
  });
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  // BƯỚC 2: lắng nghe - on; các hàm nằm ở bước 3
  socket.on('connect', askToWatch); // vừa nối xong, kể cả nối lại sau khi rớt mạng
  socket.on('score', showScore); // bàn trọng tài vừa đổi điểm
  socket.on('disconnect', reportLostConnection); // mất kết nối
  socket.on('hidden', stopAndReport); // ban tổ chức vừa ẩn giải

  // BƯỚC 3: việc phải làm khi từng chuyện xảy ra

  /** Xin server cho theo dõi trận. Server không nhớ máy đã ngắt nên lần nối nào cũng phải xin lại. */
  function askToWatch() {
    const connectionId = socket.id;
    socket
      .timeout(WATCH_TIMEOUT_MS)
      .emit('watch', { matchId }, (error: Error | null, ack: unknown) => {
        // Câu trả lời tới trễ, của lần nối trước hoặc sau khi đã dừng, thì bỏ qua
        if (!socket.connected || socket.id !== connectionId) {
          return;
        }
        const answer = record(ack);
        switch (readWatchAnswer(error, answer)) {
          case 'show-score':
            onLiveChange(true);
            showScore(answer.score);
            break;
          case 'try-again':
            retryTimer = setTimeout(askToWatch, WATCH_RETRY_MS);
            break;
          case 'unavailable':
            stopAndReport();
            break;
        }
      });
  }

  /** Đưa bảng điểm mới lên màn; bản sai khuôn thì giữ điểm đang hiện. */
  function showScore(value: unknown) {
    const score = readScore(value);
    if (score) {
      onScore(score);
    }
  }

  /** Báo màn là đang mất nối; không cần tự nối lại vì thư viện lo việc đó. */
  function reportLostConnection() {
    clearTimeout(retryTimer);
    onLiveChange(false);
  }

  /** Trận không xem được nữa: dừng hẳn và báo màn. */
  function stopAndReport() {
    stop();
    onUnavailable();
  }

  /** Thôi nghe mọi sự kiện và ngắt kết nối. */
  function stop() {
    clearTimeout(retryTimer);
    socket.off();
    socket.disconnect();
  }

  // BƯỚC 4: trả hàm dừng cho nơi gọi, để gọi khi rời màn
  return stop;
}
