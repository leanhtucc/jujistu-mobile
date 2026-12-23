# ADR 0024: Push notifications with Firebase Cloud Messaging

- Status: Accepted; Android only
- Date: 2026-12-23
- Supplements: ADR 0023 (notification centre)

## Context

ADR 0023 shows the organiser's news only while the app is open. The backend publishes the
same news to Firebase Cloud Messaging (FCM) topics named `event_<id>`, with the string
fields `event_id`, `athlete_id` and `match_id`.

## Decision

- Use `@react-native-firebase/app` and `messaging`, pinned to 26.4.2. Version 27 needs
  Node 24; the project is on Node 22.
- Users follow single events with a button on the tournament detail; only followed events
  send push. The first follow asks for `POST_NOTIFICATIONS` and registers with FCM
  (`messaging_auto_init_enabled` is `false`).
- There is no switch for all events: it was tried first, but one switch meaning "all" or
  "only the selected ones" was confusing, and news of every event would lead users to block
  the app. The centre still lists the news of all events and offers to unfollow all.
- The app subscribes to the topics of followed events that can still have news. Signing out
  drops every topic, because guests cannot unfollow; signing in restores them.
- The followed events are stored on the device, not on the account.
- FCM cannot list the topics of a device, so the subscribed event ids are stored in
  AsyncStorage. They are written before subscribing, so a topic can always be dropped.
- A pressed notification uses the same target mapping and navigation as an item of the
  centre. A message that arrives while the app is open reloads the centre instead of
  showing a system notification.
- `google-services.json` stays out of git. `android/app/build.gradle` applies the Google
  plugin only when the file exists; without it the app builds and the follow button is hidden.
- iOS is not linked (`react-native.config.js`) and uses the stub `push-messaging.ts`. It
  needs an iOS app in Firebase, an APNs key and a macOS build first.

## Consequences

- The app and the backend must use the same Firebase project.
- A user who follows nothing gets no push, not even about a new event. That would need a
  separate topic from the backend.
- Google receives an installation identifier once push is on; the privacy policy says so.
- Devices without Google Play services do not receive push.
