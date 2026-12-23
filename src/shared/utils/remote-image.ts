/** Nguồn ảnh từ URL cho `Image`, dùng chung cho Home và Shop. */
import type { ImageURISource } from 'react-native';

// Wikimedia (nơi lưu ảnh catalogue) trả 403 cho User-Agent okhttp mặc định của Android
const IMAGE_HEADERS = {
  'User-Agent': 'JujistuApp/1.0 (Android; React Native)',
};

/** Đổi URL thành `source` có kèm User-Agent của app. */
export function remoteImage(uri: string): ImageURISource {
  return { uri, headers: IMAGE_HEADERS };
}
