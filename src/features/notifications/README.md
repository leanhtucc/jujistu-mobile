# notifications

Notification centre bottom sheet, opened from the Home bell (ADR-0023).

```text
MainNavigator -> useNotifications -> notification-service -> GET /public/events
                        |                                    GET /public/events/:id/announcements
                        -> useAccountIds -> notification-id-storage -> AsyncStorage
```

- `useNotifications(userId)` merges the announcements of live, upcoming and recently ended
  events, newest first, up to 50. Guests have no bell, so the shell passes `null`.
- `hasUnread` is true while an item's id is not stored as read. Opening the centre reloads
  the list and marks everything shown as read.
- Read ids, removed ids and followed events are stored per account (ADR-0026).
- `remove`/`removeAll` hide news on this device only, with `undoRemove` until the centre is
  opened again. The server and other users are not affected.
- `select(item, onNavigate)` closes the sheet and reports `item.target`; the app shell
  maps the target to a route (`handleNotificationTarget` in `MainNavigator.tsx`).
- `push` is following events for push (ADR-0024): `usePushNotifications` -> `push-subscriptions`
  (topics `event_<id>` of this device) -> `push-messaging` (Firebase on
  Android, stub on iOS). `push.toggleFollow(id)` is the button on the tournament detail; the
  first follow asks for permission. Nothing is followed by default.
- `MainNavigator` calls the hook once and shares it between the Home tab and the detail screen.
- `NotificationCenter` is a pure view with loading, error and empty states.
