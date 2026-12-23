# ADR 0023: Notification centre from event announcements, read state on the device

- Status: Accepted
- Date: 2026-12-22
- Supersedes: the notification parts of ADR 0019 (static content)

ADR 0022 is reserved by the ticket sales branch.

## Context

The notification centre showed static items. The competition API now publishes the
organiser's announcements, but only per event and without a read flag. The unread dot
must stay off after a restart once the user has read the news.

## Decision

- `useNotifications` reads `/public/events`, then the announcements of events that are
  live or upcoming, or that ended and started within the last 30 days. The lists are
  merged newest first, up to 50 items. One failing event does not hide the others.
- Opening the centre reloads the list and marks every item shown as read.
- Read ids are stored on the device with `@react-native-async-storage/async-storage`
  2.2.0 (at most 500 ids of public announcements). `react-native-keychain` stays reserved
  for credentials.
- Users can remove one item or all of them, with an undo. The news is public and shared, so
  removing only hides its id on the device, stored like the read ids; the API is not called.
- Version 2.2.0 is pinned instead of 3.x because 3.x needs an extra Maven repository in
  the Android build.
- Guests have no bell, so the hook makes no request for them.

## Consequences

- Read and removed state is per device and is lost when the app is uninstalled.
- One request is made per relevant event. A combined endpoint should replace this if the
  number of open events grows.
- The library contains native code: Android and iOS need a rebuild (`pod install` on iOS).
- News only arrives while the app is open. Push notifications are
  covered by ADR 0024.
