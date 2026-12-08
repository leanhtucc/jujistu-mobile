# ADR-0020: Email + Password Authentication Against the Identity API

- Status: Accepted
- Date: 2026-12-08
- Owners: JUJISTU mobile team
- Supersedes: ADR-0007

## Context

ADR-0007 specified passwordless email OTP. The ViJJ backend (identity service behind the
gateway at `https://api.anhpddev.com`) implements email + password only and has no OTP
endpoints. Verified against the live Swagger and API on 2026-12-08.

## Decision

- Guest flow is `Welcome -> Login`. Login collects email and password.
- Sign-in sequence (`hooks/sign-in.ts`): `POST /api/identity/auth/login` returns tokens only,
  tokens are stored through `tokenManager`, then `GET /api/identity/me` loads the profile and
  seeds the `currentUser` cache. If the profile call fails the tokens are cleared again.
- Registration (`POST /api/identity/auth/register`) returns the profile without tokens, so the
  hook signs in with the same credentials afterwards.
- Refresh uses `POST /api/identity/auth/refresh` with `{ refresh_token }`; the refresh token
  rotates. Access tokens live 15 minutes, refresh tokens 7 days.
- Backend error codes arrive as the error message (`INVALID_CREDENTIALS`, `LOGIN_LOCKED`,
  `AUTH_UNAVAILABLE`) and are mapped to user copy inside the feature hooks.
- `apiBaseUrl` is set for development and staging. Production stays unset until the release URL
  is agreed; without it the typed mock API answers.
- Account deletion has no fan route on the backend yet; `deleteAccount` fails explicitly instead
  of faking success. This must be resolved before release (Luật 91/2025/QH15).

## Consequences

- OTP screen, hooks and route are removed; the `AppOtpField` atom remains in `src/ui`.
- The login lock (5 failures per email + IP, 10 minutes) is shown as fixed copy.
