/* eslint-env jest */
jest.mock('react-native-reanimated', () => {
  const reanimatedMock = require('react-native-reanimated/mock');
  reanimatedMock.default.call = () => {};
  return reanimatedMock;
});

// The WebView native module does not exist under Jest.
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));

// Trình chọn ảnh là module native; test nào cần thì tự đặt kết quả trả về.
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

// Module native lưu trữ không có trong Jest; dùng bản lưu trong bộ nhớ của thư viện.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
