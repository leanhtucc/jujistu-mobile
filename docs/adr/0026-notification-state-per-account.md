# ADR 0026: Notification state per account on the device

- Status: Accepted
- Date: 2026-12-24
- Supersedes: the device-wide storage in ADR 0023 and ADR 0024

## Context

Read ids, removed ids and followed events were stored once per device. A new account on the
same device inherited them: it saw an empty centre because the previous user had removed the
news, and it already followed events it never chose.

## Decision

- The three lists are stored in AsyncStorage under `notifications.<list>.<userId>`.
- `useAccountIds` loads and saves one list for the signed-in account. It returns `null` until
  the list of that account is loaded, so the state of the previous account is never shown.
- The subscribed topics (`notifications.pushEventIds`) stay device-wide, because Firebase
  subscribes the device, not the account. Switching accounts syncs them to the new account.
- The old device-wide lists are not migrated: they cannot be attributed to an account.

## Consequences

- After the update every account starts with all news unread and follows nothing once.
- The state is still not shared between devices; that needs an API.
- The lists of an account stay on the device after signing out. They hold only the account id
  and ids of public news and events.
