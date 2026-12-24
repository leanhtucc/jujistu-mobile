# Dependency risk register

Last reviewed: 2026-09-28

## Open advisories

### React Native 0.87 / Metro toolchain

`npm audit --omit=dev` reports high-severity denial-of-service advisories in the
React Native 0.87.1 Metro dependency tree. npm currently suggests downgrading core
packages to 0.86.3, which is not a compatible patch and would violate the accepted
project baseline.

Decision: do not use `npm audit fix --force` or downgrade individual React Native
packages. Track an upstream 0.87 patch and upgrade the complete matching React
Native package set together after native validation.

### React Navigation URL parsing

React Navigation 7.3.18 currently resolves `query-string` 7.1.3, which depends on a
version of `decode-uri-component` affected by GHSA-vcc3-ghjq-m6fr. npm reports no
compatible fix for the latest stable React Navigation 7 release.

Current exposure is limited because JUJISTU does not enable external deep linking
or parse untrusted URLs into navigation state.

Decision:

- do not enable deep linking until the advisory is fixed or a focused threat review
  accepts a mitigation;
- do not switch the production base to React Navigation 8 alpha solely to silence
  the audit;
- review this entry whenever React Navigation is upgraded; and
- treat any external URL-navigation feature as security-sensitive.

### AsyncStorage 2

`@react-native-async-storage/async-storage` 2.2.0 stores the ids of notifications already
read (ADR 0023). Its storage is not encrypted.

Decision:

- never store tokens, credentials or personal data in it; tokens stay in
  `react-native-keychain` behind `tokenManager`;
- pin 2.2.0; moving to 3.x changes the Android repositories and needs its own review; and
- validate Android and iOS native builds after dependency changes.

### React Native Firebase 26

`@react-native-firebase/app` and `messaging` 26.4.2 deliver push notifications on Android
(ADR 0024).

Decision:

- keep both packages on the same version; 27.x needs Node 24;
- do not add other Firebase modules, such as Analytics, without a privacy review;
- never commit a service-account key; and
- treat push payloads as untrusted: only the ids are read, to open a known screen.

### React Native Image Picker 8

`react-native-image-picker` 8.3.0 opens the system photo picker for the profile avatar
(ADR 0027).

Decision:

- use only `launchImageLibrary`; the camera and `includeExtra` need extra permissions and a
  privacy review; and
- validate Android and iOS native builds after upgrades.

## Review process

Run `npm audit --omit=dev` for dependency pull requests. Audit output is evidence,
not an instruction to apply breaking upgrades automatically. Document unresolved
runtime advisories here with exposure, mitigation, owner, and review trigger.
