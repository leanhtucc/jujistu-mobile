# Environment configuration

JUJISTU supports three build environments:

- `development`
- `staging`
- `production`

The environment is selected when Metro starts or creates a JavaScript bundle. The
scripts in `package.json` set `JUJISTU_ENV` consistently on Windows, macOS, and
Linux. Stop a running Metro process before switching environments.

## Commands

| Environment | Metro                      | Android                      | iOS                      |
| ----------- | -------------------------- | ---------------------------- | ------------------------ |
| Development | `npm start`                | `npm run android`            | `npm run ios`            |
| Staging     | `npm run start:staging`    | `npm run android:staging`    | `npm run ios:staging`    |
| Production  | `npm run start:production` | `npm run android:production` | `npm run ios:production` |

The environment name and native build configuration are separate concerns. For
example, `android:production` selects production application configuration but does
not automatically create or sign a release build.

## Public values and secrets

Public configuration comes from one `.env` file per environment:
`.env.development`, `.env.staging` and `.env.production`. They are ignored by git;
create them by copying `.env.example`. `babel.config.js` reads the file matching
`JUJISTU_ENV` and inlines only the allowlisted keys into the bundle:

| Key            | Meaning                                                              |
| -------------- | -------------------------------------------------------------------- |
| `API_BASE_URL` | Backend base URL. Required: Metro refuses to bundle without it.      |
| `API_DEBUG`    | `true` or `false`. Optional; defaults to `false` only in production. |

`src/shared/config/appConfig.ts` turns these values into the typed `appConfig`. Jest
reads the committed `.env.example` instead, so tests do not depend on local files.

Metro caches compiled files by their own content, not by `.env`. After editing a
`.env` file, stop Metro and restart it with `npm start` (which resets the cache).

Anything bundled into a mobile application can be extracted by an end user. Never
place passwords, private API keys, signing credentials, service-account keys,
access tokens, or refresh tokens in this configuration or in an `.env` file.
Runtime user credentials must later use Keychain/Keystore-backed secure storage.

## Firebase (push notifications)

Push notifications on Android need `android/app/google-services.json`, downloaded from the
Firebase console (Project settings > General > Android app `com.jujistu.app`). It must come
from the same Firebase project as the backend. The file is ignored by git; without it the
app still builds and hides the follow button. Never add a Firebase service-account key to
this repository. See ADR 0024.

## Validation

Application bootstrap validates the environment before rendering. Configuration
also enforces:

- only the three supported environment names;
- HTTPS API URLs for staging and production;
- HTTP only for known local development hosts; and
- normalized API URLs without a trailing slash.

The Babel plugin only replaces the allowlisted `process.env.JUJISTU_ENV`,
`process.env.API_BASE_URL` and `process.env.API_DEBUG` references. It does not expose
other keys from the `.env` file or the machine's environment variables to JavaScript.

## Native identifiers

All environments currently retain the approved identifiers:

- Android: `com.jujistu.app`
- iOS: `com.jujistu.app`

Do not add application ID suffixes, schemes, targets, or separate signing setups
until the team explicitly decides whether independently installable staging and
production applications are required. That change needs its own ADR.
