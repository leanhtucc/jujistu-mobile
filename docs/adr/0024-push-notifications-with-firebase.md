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
- Push is off until the user turns on the switch in the notification centre. Only then
  does the app ask for `POST_NOTIFICATIONS` and register with FCM
  (`messaging_auto_init_enabled` is `false`).
- The switch in the notification centre is the main switch. With no event selected, the app
  subscribes to the topics of all events shown in the centre and drops topics that leave
  the list. The button on a tournament selects that event; once any event is selected,
  only selected events are subscribed to. Dropping the last selected event turns push off,
  so nobody starts receiving every event by dropping one. The centre has a link back to all.
- Signing out drops every topic, because guests have no switch.
- The selection is stored on the device, not on the account.
- FCM cannot list the topics of a device, so the subscribed event ids are stored in
  AsyncStorage. They are written before subscribing, so a topic can always be dropped.
- A pressed notification uses the same target mapping and navigation as an item of the
  centre. A message that arrives while the app is open reloads the centre instead of
  showing a system notification.
- `google-services.json` stays out of git. `android/app/build.gradle` applies the Google
  plugin only when the file exists; without it the app builds and the switch is hidden.
- iOS is not linked (`react-native.config.js`) and uses the stub `push-messaging.ts`. It
  needs an iOS app in Firebase, an APNs key and a macOS build first.

## Consequences

- The app and the backend must use the same Firebase project.
- A new event is only subscribed to the next time the app loads the event list.
- Google receives an installation identifier once push is on; the privacy policy says so.
- Devices without Google Play services do not receive push.
