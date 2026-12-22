# ADR 0021: Play videos through the YouTube embed

- Status: Accepted
- Date: 2026-12-22
- Supersedes: the playback decisions of ADR 0015 (feature ownership is unchanged)

## Context

The competition API publishes the organiser's videos as YouTube links, without a
media file URL. `react-native-video` cannot play a YouTube link, and extracting the
stream breaks YouTube's terms.

## Decision

- `YouTubePlayer` opens `https://www.youtube-nocookie.com/embed/<id>` in the
  `react-native-webview` that the shop checkout already uses.
- The request sends `Referer: https://com.jujistu.app`. Without it YouTube answers
  with error 153 and does not play.
- Only an 11-character YouTube id from the server reaches the URL. The WebView stays
  on the embed page; other `https` links open outside the app and everything else is
  blocked.
- The page owns controls, buffering, fullscreen and playback errors. The app pauses
  the video when it leaves the foreground.

## Consequences

- YouTube receives the viewer's IP address and player data when a video is opened, so
  the privacy policy must name it.
- `react-native-video` has no importer left. Removing it is a separate native change.
