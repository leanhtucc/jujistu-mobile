# ADR 0027: Profile avatar uploaded directly to Cloudinary

- Status: Accepted; Android only until the iOS build is validated
- Date: 2026-12-25
- Supplements: ADR 0020 (email and password auth against the identity API)

## Context

Users can edit their name and phone but not their photo. The identity API does not accept
files: it signs an upload, the client sends the file to Cloudinary, and `PATCH /me` stores
the returned link.

## Decision

- Use `react-native-image-picker`, pinned to 8.3.0. It opens the system photo picker, so
  Android needs no storage or media permission. The camera is not used.
- Pin `androidx.activity` 1.9.3 in the Android app: the library requires 1.9 or newer while
  `minSdkVersion` is below 30, and the other dependencies resolve to 1.8.1.
- `useUpdateAvatar` picks the photo, uploads it and saves the link in one step; there is no
  separate Save button for the photo.
- The upload goes through the shared `apiRequest` with `skipAuth` and the skip-unauthorized
  header. The access token is never sent to Cloudinary, and a 401 from Cloudinary never
  refreshes or ends the session.
- The signed fields are sent back exactly as received. The backend fixes the file name to
  the account id, so a new photo replaces the old one.
- The photo is resized to at most 1024 px before the upload.

## Consequences

- If saving the link fails after the upload, the old photo is already replaced on Cloudinary.
- Removing the photo clears the link from the profile; the file stays on Cloudinary.
- Cloudinary is a new processor of personal data outside Vietnam. The privacy policy text that
  names it is a draft and needs legal review before the release.
- iOS has `NSPhotoLibraryUsageDescription` but still needs a macOS build before the feature
  ships there.
