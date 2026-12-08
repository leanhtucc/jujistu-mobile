# Auth API Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mock/OTP auth in the app with the real ViJJ identity API (email + password) through the existing hooks -> service -> `apiRequest` boundary.

**Architecture:** Only `src/features/auth/services` and `src/shared/services/api/paths.ts` learn the new wire format; hooks keep their public contract, screens change only where the flow itself changes (password login, `full_name`, error codes). Tokens stay in `tokenManager`, single-flight refresh stays in `refresh-token.ts`.

**Tech Stack:** React Native 0.87, TanStack Query, Jest. Backend: NestJS behind a gateway, `C:\Users\Microsoft\Documents\web_jujitsu\BE_Web\BE-Jujitsu` (identity: `apps/identity/src/features/auth`).

**Spec:** Backend contract below (read from BE source: `auth.controller.ts`, `me.controller.ts`, DTOs, `Docs`). Swagger: `https://api.anhpddev.com/api/docs`.

## Backend contract (source of truth)

Base URL `https://api.anhpddev.com`; fan routes go through the gateway as `/api/identity/...`.

| Action                                | Request                                                                                        | Success response                                                                                                                                                                                                                                                                                                                                                | Errors                                                                                          |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Register                              | `POST /api/identity/auth/register` `{email, password(8..72 bytes), full_name(1..100), phone?}` | 201 `{id,email,full_name,phone}` — **no tokens**                                                                                                                                                                                                                                                                                                                | 409 email exists, 400 validation                                                                |
| Login                                 | `POST /api/identity/auth/login` `{email, password}`                                            | 200 `{access_token, token_type:"Bearer", expires_in, refresh_token, refresh_expires_at}` — **no user**                                                                                                                                                                                                                                                          | 401 `INVALID_CREDENTIALS`, 429 `LOGIN_LOCKED` + `Retry-After` (seconds), 503 `AUTH_UNAVAILABLE` |
| Refresh                               | `POST /api/identity/auth/refresh` `{refresh_token}`                                            | 200, same shape as login (refresh token rotates)                                                                                                                                                                                                                                                                                                                | 401                                                                                             |
| Me                                    | `GET /api/identity/me` (Bearer)                                                                | `{id,email,full_name,phone,status}`                                                                                                                                                                                                                                                                                                                             | 404 if locked/deleted                                                                           |
| Update me                             | `PATCH /api/identity/me` `{full_name?, phone?}`                                                | new profile                                                                                                                                                                                                                                                                                                                                                     | 400 `EMPTY_UPDATE`                                                                              |
| Logout                                | `POST /api/identity/auth/logout` (Bearer)                                                      | 204, empty body                                                                                                                                                                                                                                                                                                                                                 | 401                                                                                             |
| Error body (verified live 2026-12-08) |                                                                                                | Service errors: `{message, error, statusCode}`; `message` is a code string (`INVALID_CREDENTIALS`, `UNAUTHORIZED`, `FORBIDDEN`, `EVENT_NOT_FOUND`) or, for 400 validation, an **array of strings**. `normalizeHttpError` only reads string messages, so it must handle arrays. Gateway-originated errors use `{statusCode, code, message, requestId, service}`. |                                                                                                 |

Live facts: `expires_in` = 900 s; `refresh_expires_at` is epoch **milliseconds**; refresh returns a new refresh token but the old one was still accepted once afterward (no strict reuse detection); `/me` still returns 200 with the access token after `/auth/logout` (stateless JWT, valid until it expires), so logout must clear local tokens.

Mismatches with the app today:

1. App is passwordless OTP (ADR-0007); BE has **no OTP endpoints**.
2. App paths are `/api/auth/...`; BE is `/api/identity/auth/...`, refresh is `/auth/refresh` not `/auth/refresh-token`.
3. App parser expects `user` inside the login response and `displayName`; BE returns no user and `full_name`.
4. BE has **no fan account-deletion endpoint** (only admin `DELETE /users/:id`); the app's `deleteAccount` calls a non-existent route.
5. `appConfig.apiBaseUrl` is `null` in every environment, so `apiRequest` silently falls back to `mock-api`.

## Global Constraints

- Screens call hooks only; services own endpoints and DTO -> model mapping (AGENTS.md, ADR-0013).
- Tokens only via `tokenManager`; never in query cache, nav params, logs.
- One shared transport (`apiRequest`); refresh stays single-flight with `SKIP_UNAUTHORIZED_HANDLER_HEADER`.
- No hardcoded URLs outside the environment config mechanism in `docs/environment-configuration.md`; production must be HTTPS (`validateApiBaseUrl`).
- Test account for manual checks only: `user@gmail.com` / `12345678` (never committed to source or fixtures).
- ADR-0007 changes -> update the ADR in the same change. Commits `type(scope): subject`; run `npm run verify` at the end.

## Review Focus

- Wrong password -> 401 `INVALID_CREDENTIALS` shows a generic "email or password incorrect" message, not the raw code.
- 5th failed attempt -> 429 `LOGIN_LOCKED`: UI shows a wait time from `Retry-After` and disables submit.
- Register succeeds but the follow-up login fails (network drop): user sees "account created, please sign in", not a duplicate-register retry.
- Logout when the server call fails or token already expired: local tokens are still cleared.
- Refresh returns 401 (revoked/locked user): session cleared once, user lands on guest flow, no retry loop.

---

### Task 1: Config and paths

**Files:**

- Modify: `src/shared/config/appConfig.ts` (set `apiBaseUrl: 'https://api.anhpddev.com'` for development/staging per the env doc; production decided by the user)
- Modify: `src/shared/services/api/paths.ts`
- Test: `__tests__` for `createAppConfig` (existing config test file)

**Interfaces:**

- Produces: `AUTH_API_PATHS = { login:'/api/identity/auth/login', register:'/api/identity/auth/register', refreshToken:'/api/identity/auth/refresh', logout:'/api/identity/auth/logout', me:'/api/identity/me' }`; `requestOtp`, `verifyOtp`, `forgotPassword`, `deleteAccount` removed or marked unsupported until Task 6.

- [ ] **Step 1:** Write test: `createAppConfig('development', {apiBaseUrl:'https://api.anhpddev.com',...}).apiBaseUrl === 'https://api.anhpddev.com'`; `http://` outside development throws.
- [ ] **Step 2:** Update `settings` and `AUTH_API_PATHS`; run `npx jest src/shared` -> PASS.
- [ ] **Step 3:** Confirm `mock-api.ts` is bypassed when `apiBaseUrl` is set (`http-client.ts:162`); keep mock only for features not yet integrated.
- [ ] **Step 4:** Commit `feat(auth): point API config and auth paths at the identity gateway`.

### Task 2: DTO parsers

**Files:** Modify `src/features/auth/services/auth-api.types.ts`, `src/features/auth/types/auth.types.ts`; test `auth-api.types.test.ts`.

**Interfaces:**

- Produces: `parseTokenData(v): TokenResponse` (unchanged signature, reads `access_token`/`refresh_token`); `parseUserProfile(v): UserProfile` mapping `full_name -> displayName`, `phone -> phone?: string | null`; `parseRegisteredUser(v): UserProfile`; `RegisterPayload` becomes `{email, password, fullName, phone?}`; `AuthSession` stays `{user, accessToken, refreshToken}`.

- [ ] **Step 1:** Tests with the exact BE payloads from the table: login payload parses to tokens; `/me` payload `{id,email,full_name:"Nguyễn Văn A",phone:null,status:"ACTIVE"}` -> `displayName:"Nguyễn Văn A"`; login payload without `refresh_token` throws.
- [ ] **Step 2:** Run -> FAIL. Implement; remove `parseAuthSessionResponse` user requirement and OTP parsers (Task 4 decides OTP). Run -> PASS.
- [ ] **Step 3:** Commit `feat(auth): parse identity login and profile payloads`.

### Task 3: Services

**Files:** Modify `src/features/auth/services/auth-service.ts`; test `auth-service.test.ts` (mock `apiRequest`).

**Interfaces:**

- Produces: `login(c: LoginCredentials): Promise<TokenResponse>` (skip access token header); `register(p: RegisterPayload): Promise<UserProfile>` sending `full_name`; `getCurrentUser(): Promise<UserProfile>`; `refreshSession(rt): Promise<TokenResponse>` (path `/auth/refresh`, both skip headers, as now); `logout(): Promise<void>` tolerating 204/empty body.

- [ ] **Step 1:** Tests asserting path, method, body keys (`full_name`, `refresh_token`), and skip headers per function; logout resolves on an empty body.
- [ ] **Step 2:** Run -> FAIL. Implement; run -> PASS.
- [ ] **Step 3:** Commit `feat(auth): call identity auth endpoints`.

### Task 4: Hooks and screens

**Files:** Modify `use-login.ts`, `use-register.ts`, `use-logout.ts`, `LoginScreen.tsx`, `RegisterScreen.tsx`, `AuthNavigator.tsx`, `src/features/auth/index.ts`, `docs/adr/0007-passwordless-email-otp-auth.md` (supersede with a new ADR), feature README; tests per hook.

**Interfaces:**

- `useLogin().login(c)`: service login -> `tokenManager.saveTokens` -> `getCurrentUser()` -> seed `authQueryKeys.currentUser()`; if `/me` fails, clear tokens and rethrow.
- `useRegister().register(p)`: service register -> then `useLogin` flow with same credentials; if only the login step fails, throw an error flagged `registeredButNotSignedIn`.
- `useLogout().logout()`: call service, then always `tokenManager.clearTokens()` and remove auth queries.
- Error mapping helper in the auth feature: `INVALID_CREDENTIALS`, `LOGIN_LOCKED` (+ seconds), 409 email exists, `AUTH_UNAVAILABLE` -> Vietnamese user messages (strings stay in the feature).

- [ ] **Step 1:** Hook tests: login saves tokens before calling `/me`; `/me` failure leaves no tokens; register-then-login-failure path; logout clears tokens when the server rejects.
- [ ] **Step 2:** Run -> FAIL. Implement hooks; run -> PASS.
- [ ] **Step 3:** Screens: LoginScreen collects email + password and signs in directly (OTP step removed from `AuthNavigator`); RegisterScreen sends `fullName`, optional phone, keeps explicit unchecked consent. Screen test per interaction (wrong password message, locked state disables submit).
- [ ] **Step 4:** Retry-After: check whether `apiRequest` exposes response headers; if not, extend `normalizeHttpError`/`RateLimitError` in shared transport to carry `retryAfterSeconds` (generic transport concern, allowed there).
- [ ] **Step 5:** Commit `feat(auth): password sign-in against the identity API`.

### Task 5: Refresh and startup session restore

**Files:** `use-auth-transport-bridge.ts`, `use-auth-session.ts`, tests for single-flight refresh with rotated refresh token.

- [ ] **Step 1:** Test: two concurrent 401s -> exactly one `POST /auth/refresh`; new refresh token saved; refresh 401 -> tokens cleared, state `guest`, no second attempt.
- [ ] **Step 2:** Verify the existing implementation passes with the new path; fix only if it fails. Test startup with stored tokens: `/me` 404/401 -> guest.
- [ ] **Step 3:** Commit `test(auth): cover refresh rotation and session restore`.

### Task 6: Account deletion (blocked on BE)

BE has no fan delete route; Luật 91/2025 requires one. Ask the BE owner for `DELETE /api/identity/me` (or equivalent). Until then `useDeleteAccount` must not pretend success: keep it throwing a clear "not available" error, or hide the entry point. Implement after the BE ships it (service + test mirroring Task 3).

### Task 7: Verify against the real API

- [ ] **Step 1:** Manual API check (token not printed): login with the test account, `GET /me`, refresh, logout against `https://api.anhpddev.com`.
- [ ] **Step 2:** `npm run verify` -> PASS (report pre-existing failures separately).
- [ ] **Step 3:** Run the app on Android emulator: register new test user, login, kill app and reopen (session restores), logout. Run `vn-law-check` on the auth flow.

## Phase 2 (after auth, separate plan)

Public competition routes (no token): `GET /api/competition/public/events`, `/events/:id`, `/events/:eventId/categories` -> map to Home upcoming tournaments / event detail through `features/*` hooks, replacing fixtures in `mock-api`/data seams (ADR-0019). `GET /api/competition/admin/athletes` needs an admin token (fan token gets 403), so the Athletes feature cannot be integrated until BE exposes a public/fan athletes route.
