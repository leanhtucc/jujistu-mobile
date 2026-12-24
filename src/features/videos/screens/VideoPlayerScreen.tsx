import { semanticColors, typography } from '@jujistu/shared/theme';
import {
  getResponsiveContentWidth,
  scaleResponsiveValue,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { useTrackMission } from '@jujistu/shared/hooks/use-track-mission';
import { AppHeader } from '@jujistu/ui';
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VideoListItem } from '../components/VideoListItem';
import { VideoListState } from '../components/VideoListState';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { listOtherVideos } from '../data/video-selectors';
import { useCountVideoView, useVideos } from '../hooks/use-videos';

const currentAppLogo = require('../../../../assets/app/LogoApp.png');

export interface IVideoPlayerScreenProps {
  readonly onBack: () => void;
  readonly onSelectVideo: (videoId: string) => void;
  readonly videoId: string;
}

/** Màn phát video theo `videoId` bằng trình phát YouTube, bên dưới là các video khác; báo "Video không tồn tại" nếu không tìm thấy. */
export function VideoPlayerScreen({
  onBack,
  onSelectVideo,
  videoId,
}: IVideoPlayerScreenProps) {
  const insets = useSafeAreaInsets();
  const responsive = useResponsive();
  const contentWidth = getResponsiveContentWidth(responsive, 0);
  // Hệ số phóng chữ theo kích thước màn hình (tối đa 1.35)
  const textScale = scaleResponsiveValue(1, responsive, {
    maxScale: 1.35,
    roundToPixel: false,
  });
  const library = useVideos();
  const video = library.videos.find(item => item.id === videoId);
  const otherVideos = video ? listOtherVideos(library.videos, video) : [];
  useCountVideoView(video?.id);
  // Video được tính cho nhiệm vụ xem video sau khi mở đủ 30 giây
  useTrackMission('WATCH_VIDEO', video ? `video:${videoId}` : null, 30_000);

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top }} />
      <AppHeader
        backAccessibilityLabel="Quay lại danh sách video"
        onBackPress={onBack}
        title="Video nổi bật"
      />
      {video ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
          style={[styles.content, { width: contentWidth }]}
        >
          <YouTubePlayer title={video.title} youtubeId={video.youtubeId} />
          <View style={styles.metadata}>
            <Text
              accessibilityRole="header"
              style={[
                styles.title,
                {
                  fontSize:
                    (typography.heading.lg.fontSize as number) * textScale,
                  lineHeight:
                    (typography.heading.lg.lineHeight as number) * textScale,
                },
              ]}
            >
              {video.title}
            </Text>
            <View style={styles.channelRow}>
              <Image
                accessibilityIgnoresInvertColors
                resizeMode="contain"
                source={currentAppLogo}
                style={[
                  styles.logo,
                  { height: 28 * textScale, width: 28 * textScale },
                ]}
              />
              <Text
                style={[
                  styles.channel,
                  {
                    fontSize:
                      (typography.body.md.fontSize as number) * textScale,
                    lineHeight:
                      (typography.body.md.lineHeight as number) * textScale,
                  },
                ]}
              >
                {video.publishedAt}
              </Text>
            </View>
          </View>
          {otherVideos.length > 0 ? (
            <>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                Video khác
              </Text>
              {otherVideos.map(item => (
                <VideoListItem
                  compact
                  item={item}
                  key={item.id}
                  onPress={onSelectVideo}
                />
              ))}
            </>
          ) : null}
        </ScrollView>
      ) : (
        <VideoListState
          emptyText="Video không tồn tại."
          isError={library.isError}
          isLoading={library.isLoading}
          onRetry={library.retry}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: semanticColors.background.canvasDeep,
  },
  content: {
    alignSelf: 'center',
  },
  sectionTitle: {
    ...typography.heading.md,
    color: semanticColors.text.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  metadata: {
    padding: 16,
    gap: 8,
  },
  title: {
    ...typography.heading.lg,
    color: semanticColors.text.primary,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logo: {
    width: 28,
    height: 28,
  },
  channel: {
    ...typography.body.md,
    color: semanticColors.text.secondary,
  },
});
