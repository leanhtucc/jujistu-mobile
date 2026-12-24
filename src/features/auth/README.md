# auth

Email + password sign-in against the identity API (ADR-0020), registration, session restore, logout and
account deletion. The only feature that talks to the backend today.

## Layers

```text
Screen -> feature hook -> auth-service -> shared apiRequest -> backend
```

| Layer   | Files                                                                                                                                       |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Screens | `WelcomeScreen`, `LoginScreen`, `RegisterScreen`, `ProfileScreen` (+ `PrivacyPolicySheet` shared by both)                                   |
| Hooks   | `useLogin`, `useRegister`, `useLogout`, `useDeleteAccount`, `useUpdateProfile`, `useUpdateAvatar` (+ `sign-in.ts`, `auth-error-message.ts`) |
| Session | `useAuthSession` (startup readiness), `useCurrentUser`, `useAuthTransportBridge`                                                            |
| Service | `services/auth-service.ts` (endpoints), `auth-api.types.ts` (DTO parsing to feature models)                                                 |

## Sign-in flow

```mermaid
sequenceDiagram
  participant L as LoginScreen
  participant H as useLogin / signIn
  participant S as auth-service
  L->>H: login({ email, password })
  H->>S: loginApi (POST /auth/login)
  S-->>H: access + refresh token
  H->>H: tokenManager.saveTokens
  H->>S: getCurrentUserApi (GET /me)
  S-->>H: profile (full_name to displayName)
  H->>H: seed currentUser cache
```

After the cache is seeded, `useAuthSession` reports `authenticated` and the app shell
leaves the auth stack.

## Rules worth knowing

- Tokens are stored only through `tokenManager` (keychain), never in Query, params or logs.
- `useLogout` clears local tokens and the auth cache in `onSettled`, even when the server call
  fails. `useDeleteAccount` clears them only after the server confirms (`DELETE /me`, 204), so a
  network error never looks like a finished deletion.
- Registration has no OTP step (the identity API has none): register, then sign in with the same
  credentials. Sign-out is the logout button in the Home header; the cache is cleared with
  `clearAuthCache` (sets the user to null) because removing the query leaves mounted observers stale.
  It also removes every other cached query, so the next account on the same phone never sees the
  previous one's coins, cart, orders, tickets or address.
- The avatar goes straight to Cloudinary with a signature from the identity API and is saved as
  soon as it is picked; the access token is never sent there (ADR-0027).
- Account deletion starts from the button at the end of `ProfileScreen` and cannot be undone. The app
  shell passes `hasPendingOrder` in, because auth does not import shop or tickets: an unpaid order
  blocks the deletion.
- Account deletion and the consent checkbox follow Luật 91/2025 and NĐ 356/2025
  (consent is never pre-checked).
- `useAuthSession` exposes `isInitializing` so the splash waits for real readiness
  (ADR-0009); do not add fixed delays.
