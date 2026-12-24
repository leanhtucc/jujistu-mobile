# videos

Video library and the YouTube player (ADR-0015, ADR-0021).

```text
VideoLibraryScreen: VideoSearchHeader + VideoCategoryTabs + VideoListItem
        | open video            | useVideos -> video-service -> GET /public/videos
VideoPlayerScreen -> YouTubePlayer -> react-native-webview (YouTube embed)
```

- Both screens share one query, so the player finds its video by id without a second call.
- Below the player, "Video khác" lists up to 10 other videos, same category first. Opening
  one replaces the player route, so the old video stops and Back skips it.
- Category tabs come from the categories present in the data.
- Opening a video adds one view (`POST /public/videos/:id/view`); failures are ignored.
- Playback pauses whenever the app leaves the foreground (`AppState`).
