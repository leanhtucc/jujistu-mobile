/**
 * Trình phát YouTube nhúng (ADR-0021).
 * Luồng: VideoPlayerScreen -> YouTubePlayer (file này) -> WebView mở trang embed của YouTube.
 * Trang embed tự lo điều khiển, buffering và lỗi phát; file này chỉ dừng video khi app rời foreground.
 */
import { semanticColors } from '@jujistu/shared/theme';
import React, { useEffect, useRef } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

const EMBED_ORIGIN = 'https://www.youtube-nocookie.com/embed/';
// YouTube từ chối phát (lỗi 153) nếu trang nhúng không gửi Referer nhận diện app
const APP_REFERER = 'https://com.jujistu.app';
const PAUSE_SCRIPT = "document.querySelector('video')?.pause(); true;";

export interface IYouTubePlayerProps {
  readonly title: string;
  readonly youtubeId: string;
}

/** Khung phát một video YouTube theo tỉ lệ 16:9, có toàn màn hình. */
export function YouTubePlayer({ title, youtubeId }: IYouTubePlayerProps) {
  const webViewRef = useRef<React.ElementRef<typeof WebView>>(null);

  // Dừng video khi app xuống nền để không phát tiếng ngầm
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        webViewRef.current?.injectJavaScript(PAUSE_SCRIPT);
      }
    });
    return () => subscription.remove();
  }, []);

  return (
    <View accessibilityLabel={`Trình phát ${title}`} style={styles.root}>
      <WebView
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        // Link ra ngoài (logo YouTube, kênh) mở bằng app YouTube hoặc trình duyệt
        onShouldStartLoadWithRequest={request => {
          if (
            request.isTopFrame === false ||
            request.url.startsWith(EMBED_ORIGIN)
          ) {
            return true;
          }
          if (request.url.startsWith('https://')) {
            Linking.openURL(request.url).catch(() => undefined);
          }
          return false;
        }}
        ref={webViewRef}
        setSupportMultipleWindows={false}
        source={{
          uri: `${EMBED_ORIGIN}${youtubeId}?playsinline=1&rel=0`,
          headers: { Referer: APP_REFERER },
        }}
        style={styles.web}
        testID="youtube-player"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    backgroundColor: semanticColors.background.canvasDeep,
  },
  web: {
    flex: 1,
    backgroundColor: semanticColors.background.canvasDeep,
  },
});
