/**
 * Vòng đời phát video (ADR-0015).
 * Luồng: VideoPlayerScreen -> VideoPlaybackSurface -> useVideoPlayback (file này) -> callback của react-native-video.
 * Giữ state paused/muted/rate, buffering, tiến độ và lỗi; không tự render player.
 */
import { createLogger } from '@jujistu/shared/logger/logger';
import { useCallback, useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import type {
  OnAudioFocusChangedData,
  OnBufferData,
  OnLoadData,
  OnProgressData,
  OnVideoErrorData,
  VideoRef,
} from 'react-native-video';

const log = createLogger('VideoPlayback');

export interface IVideoPlaybackController {
  readonly currentTime: number;
  readonly duration: number;
  readonly errorMessage: string | null;
  readonly isBuffering: boolean;
  readonly isLoaded: boolean;
  readonly isMuted: boolean;
  readonly playbackRate: number;
  readonly reloadKey: number;
  readonly paused: boolean;
  readonly handleAudioFocusChanged: (data: OnAudioFocusChangedData) => void;
  readonly handleBuffer: (data: OnBufferData) => void;
  readonly handleEnd: () => void;
  readonly handleError: (data: OnVideoErrorData) => void;
  readonly handleLoad: (data: OnLoadData) => void;
  readonly handleProgress: (data: OnProgressData) => void;
  readonly pause: () => void;
  readonly retry: () => void;
  readonly toggleMuted: () => void;
  readonly togglePaused: () => void;
  readonly cyclePlaybackRate: () => void;
}

// Thứ tự tốc độ khi bấm đổi tốc độ liên tiếp, quay vòng về 1x
const PLAYBACK_RATES = [1, 1.25, 1.5, 0.75] as const;

/**
 * Hook điều khiển phát cho một instance `react-native-video` (nhận ref của player).
 * Trả về state và các handler để gắn thẳng vào prop của player; tự tạm dừng khi app rời foreground.
 */
export function useVideoPlayback(
  videoRef: React.RefObject<VideoRef | null>,
): IVideoPlaybackController {
  // State phát: tạm dừng, tắt tiếng, buffering, đã load, thời lượng, vị trí, lỗi, tốc độ
  const [paused, setPaused] = useState(false);
  const [isMuted, setMuted] = useState(false);
  const [isBuffering, setBuffering] = useState(false);
  const [isLoaded, setLoaded] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // `reloadKey` đổi thì màn hình mount lại player (dùng cho retry)
  const [reloadKey, setReloadKey] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const pause = useCallback(() => setPaused(true), []);

  // Tạm dừng khi app không còn ở trạng thái active (xuống nền, mở app khác)
  useEffect(() => {
    const handleAppStateChange = (state: AppStateStatus) => {
      if (state !== 'active') {
        setPaused(true);
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );

    return () => subscription.remove();
  }, []);

  // Các handler gắn vào callback của player: load, buffer, tiến độ, kết thúc, lỗi, audio focus
  // Video load xong: xoá trạng thái chờ và lỗi cũ, ghi nhận thời lượng hợp lệ
  const handleLoad = useCallback((data: OnLoadData) => {
    setLoaded(true);
    setBuffering(false);
    setDuration(Number.isFinite(data.duration) ? data.duration : 0);
    setErrorMessage(null);
  }, []);

  const handleBuffer = useCallback((data: OnBufferData) => {
    setBuffering(data.isBuffering);
  }, []);

  const handleProgress = useCallback((data: OnProgressData) => {
    if (Number.isFinite(data.currentTime)) {
      setCurrentTime(data.currentTime);
    }
  }, []);

  // Hết video: dừng và tua về đầu để bấm phát là xem lại từ đầu
  const handleEnd = useCallback(() => {
    setPaused(true);
    setCurrentTime(0);
    videoRef.current?.seek(0);
  }, [videoRef]);

  // Lỗi phát: ghi log, dừng phát và hiện thông báo lỗi chung cho người dùng
  const handleError = useCallback((data: OnVideoErrorData) => {
    log.error('Video playback failed', data.error);
    setPaused(true);
    setBuffering(false);
    setLoaded(false);
    setErrorMessage('Không thể phát video. Vui lòng thử lại.');
  }, []);

  // Mất audio focus (cuộc gọi, app khác phát tiếng) thì tạm dừng
  const handleAudioFocusChanged = useCallback(
    (data: OnAudioFocusChangedData) => {
      if (!data.hasAudioFocus) {
        setPaused(true);
      }
    },
    [],
  );

  // Thử lại sau lỗi: đặt lại toàn bộ state phát và tăng `reloadKey` để mount lại player
  const retry = useCallback(() => {
    setPaused(true);
    setBuffering(false);
    setLoaded(false);
    setCurrentTime(0);
    setDuration(0);
    setErrorMessage(null);
    setReloadKey(value => value + 1);
  }, []);

  // Các thao tác từ nút điều khiển; không đổi trạng thái phát khi đang hiện lỗi
  const togglePaused = useCallback(() => {
    if (!errorMessage) {
      setPaused(value => !value);
    }
  }, [errorMessage]);

  const toggleMuted = useCallback(() => setMuted(value => !value), []);

  // Chuyển sang tốc độ kế tiếp trong `PLAYBACK_RATES`
  const cyclePlaybackRate = useCallback(() => {
    setPlaybackRate(current => {
      const currentIndex = PLAYBACK_RATES.indexOf(
        current as (typeof PLAYBACK_RATES)[number],
      );
      return PLAYBACK_RATES[(currentIndex + 1) % PLAYBACK_RATES.length];
    });
  }, []);

  return {
    currentTime,
    duration,
    errorMessage,
    isBuffering,
    isLoaded,
    isMuted,
    playbackRate,
    reloadKey,
    paused,
    handleAudioFocusChanged,
    handleBuffer,
    handleEnd,
    handleError,
    handleLoad,
    handleProgress,
    pause,
    retry,
    toggleMuted,
    togglePaused,
    cyclePlaybackRate,
  };
}
