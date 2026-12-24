import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Linking, Text, TextInput } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { VideoLibraryScreen, VideoPlayerScreen } from '../src/features/videos';
import {
  filterVideos,
  listOtherVideos,
  listVideoCategories,
} from '../src/features/videos/data/video-selectors';
import { videoKeys } from '../src/features/videos/hooks/use-videos';
import {
  addVideoViewApi,
  parseVideos,
} from '../src/features/videos/services/video-service';
import {
  VIDEO_LIST,
  VIDEO_LONG_TITLE,
  VIDEO_VOD,
} from './__mocks__/data/videos';

jest.mock('../src/features/videos/services/video-service', () => ({
  ...jest.requireActual('../src/features/videos/services/video-service'),
  addVideoViewApi: jest.fn().mockResolvedValue(undefined),
}));

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

function render(element: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } },
  });
  client.setQueryData(videoKeys.list, VIDEO_LIST);
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={client}>
        <SafeAreaProvider initialMetrics={initialMetrics}>
          {element}
        </SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  return tree;
}

const texts = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => node.props.children);

describe('Video feature', () => {
  it('parses server videos and drops an id that is not a YouTube id', () => {
    const item = {
      id: 'v1',
      title: 'Chung kết',
      category: null,
      youtube_id: '7pNHWlYdVL0',
      thumbnail_url: 'https://example.test/a.jpg',
      created_at: '2026-12-15T05:00:00.000Z',
    };
    const videos = parseVideos({
      items: [item, { ...item, id: 'v2', youtube_id: '../evil?x=1' }],
    });
    expect(videos).toEqual([
      expect.objectContaining({
        id: 'v1',
        category: '',
        publishedAt: '15/12/2026',
        youtubeId: '7pNHWlYdVL0',
      }),
    ]);
    expect(() => parseVideos(null)).toThrow('Malformed video list');
  });

  it('lists categories from the data and filters by them', () => {
    expect(listVideoCategories(VIDEO_LIST)).toEqual([
      'Tất cả',
      'Highlight',
      'Tin tức',
      'Full fight',
    ]);
    expect(filterVideos(VIDEO_LIST, 'Highlight', '')).toEqual([VIDEO_VOD]);
  });

  it('shows the library and filters it in search mode', () => {
    const tree = render(
      <VideoLibraryScreen onBack={jest.fn()} onSelectVideo={jest.fn()} />,
    );
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Video nổi bật', VIDEO_LONG_TITLE.title]),
    );

    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: 'Tìm video' })
        .props.onPress(),
    );
    act(() => tree.root.findByType(TextInput).props.onChangeText('doi dau'));
    expect(texts(tree)).toContain(VIDEO_VOD.title);
    expect(texts(tree)).not.toContain(VIDEO_LONG_TITLE.title);

    act(() => tree.unmount());
  });

  it('plays the YouTube embed, counts one view and sends other links out', () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const tree = render(
      <VideoPlayerScreen
        onBack={jest.fn()}
        onSelectVideo={jest.fn()}
        videoId={VIDEO_VOD.id}
      />,
    );
    const player = tree.root.findByProps({ testID: 'youtube-player' });
    const allows = (url: string) =>
      player.props.onShouldStartLoadWithRequest({ url, isTopFrame: true });

    expect(player.props.source.uri).toContain(`/embed/${VIDEO_VOD.youtubeId}?`);
    expect(allows(player.props.source.uri)).toBe(true);
    expect(allows('https://www.youtube.com/watch?v=x')).toBe(false);
    expect(allows('intent://evil')).toBe(false);
    expect(openURL.mock.calls).toEqual([['https://www.youtube.com/watch?v=x']]);
    expect(addVideoViewApi).toHaveBeenCalledTimes(1);

    act(() => tree.unmount());
    openURL.mockRestore();
  });

  it('lists other videos under the player, same category first', () => {
    const sameCategory = { ...VIDEO_VOD, id: 'fx-same' };
    const others = listOtherVideos([...VIDEO_LIST, sameCategory], VIDEO_VOD);
    expect(others.map(video => video.id)).toEqual([
      'fx-same',
      'fx-long',
      'fx-fight',
    ]);
    expect(listOtherVideos([VIDEO_VOD], VIDEO_VOD)).toEqual([]);

    // Video chưa có nhóm không được coi là cùng nhóm với nhau
    const ungrouped = { ...VIDEO_VOD, id: 'fx-none', category: '' };
    const otherUngrouped = { ...ungrouped, id: 'fx-none-2' };
    expect(
      listOtherVideos([VIDEO_VOD, otherUngrouped, ungrouped], ungrouped),
    ).toEqual([VIDEO_VOD, otherUngrouped]);

    const onSelectVideo = jest.fn();
    const tree = render(
      <VideoPlayerScreen
        onBack={jest.fn()}
        onSelectVideo={onSelectVideo}
        videoId={VIDEO_VOD.id}
      />,
    );
    expect(texts(tree)).toContain('Video khác');
    act(() =>
      tree.root
        .findByProps({ accessibilityLabel: `Phát ${VIDEO_LONG_TITLE.title}` })
        .props.onPress(),
    );
    expect(onSelectVideo).toHaveBeenCalledWith(VIDEO_LONG_TITLE.id);
    act(() => tree.unmount());
  });

  it('reports an unknown video', () => {
    const tree = render(
      <VideoPlayerScreen
        onBack={jest.fn()}
        onSelectVideo={jest.fn()}
        videoId="missing"
      />,
    );
    expect(texts(tree)).toContain('Video không tồn tại.');
    act(() => tree.unmount());
  });
});
