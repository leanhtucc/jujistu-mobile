// Firebase chỉ dùng trên Android. iOS chưa có app Firebase nên không link phần native (ADR-0024).
const androidOnly = { platforms: { ios: null } };

module.exports = {
  dependencies: {
    '@react-native-firebase/app': androidOnly,
    '@react-native-firebase/messaging': androidOnly,
  },
};
