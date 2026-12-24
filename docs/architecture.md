# Source architecture

JUJISTU uses feature-based modules with lightweight dependency boundaries. Create
folders only when code has a current responsibility; an empty directory is not
architecture.

## Layers

```text
src/
├── app/                   application-wide composition
│   ├── App.tsx            root: bootstrap, providers, RootNavigator
│   ├── bootstrap/         one-time startup (validated config, startup log)
│   ├── navigation/        Root/Auth/Main navigators, routes, bottom tabs, useStartupReadiness
│   └── providers/         AppProviders and ApiAccessTokenBridge (token + 401 refresh wiring)
├── features/              user-facing capabilities, one folder per feature
│   ├── auth/              email/password sign-in and registration, session hooks
│   ├── home/              Home v4 screen and sections
│   ├── athletes/          athlete list and career journey
│   ├── tournaments/       tournament list and detail: schedule, results, medal table
│   ├── shop/              catalogue, cart, checkout, orders
│   ├── missions/          missions, streak, coin and gem wallet
│   ├── tickets/           session, zone and seat selection; SePay payment; QR passes
│   ├── notifications/     notification center: event announcements, on-device read state
│   └── videos/            video library, search, YouTube playback
├── ui/                    product design system, consumed through `@jujistu/ui`
│   ├── atoms/             smallest primitives, including AppIcon and generated glyphs
│   ├── molecules/         compositions of atoms (sheets, tabs, toast, tooltip…)
│   ├── organisms/         larger sections (header, bottom navigation, sign-in gate)
│   ├── templates/         reusable screen-level layouts (none yet)
│   └── utils/             UI-only helpers
└── shared/                reusable, product-agnostic infrastructure
    ├── config/            typed app configuration built from the `.env` values
    ├── constants/         responsive size classes and helpers
    ├── errors/            structured AppError hierarchy
    ├── hooks/             cross-feature hooks (mission tracking, transient message)
    ├── logger/            tagged logger with automatic PII/credential redaction
    ├── utils/             small pure helpers (date formatting)
    ├── services/api/      http-client, query-client, token-manager, refresh lock, paths, mock API
    └── theme/             primitive and semantic design tokens
```

Features currently backed by the API through a `services/` folder: auth, home, athletes,
tournaments, shop, missions, videos, notifications, and tickets. The ticket section of
Home gets its sessions from the tickets feature through `src/app`.

## Dependency direction and data flow

The allowed dependency direction is:

```text
app ──────> features ──────> ui ──────> shared
 │             └──────────────────────> shared
 ├───────────────────────> ui
 └───────────────────────────────────> shared
```

- `app` may compose features, UI, and shared infrastructure.
- A feature may import its own files, `ui`, and `shared`.
- A feature must not import `app` or another feature.
- `ui` may import `shared`, but must not import `app` or a feature.
- `shared` must not import `ui`, `app`, or any feature.
- `app` imports a feature through that feature's `index.ts` public API.
- Application-wide destination configuration belongs to `app/navigation`; a feature
  must not own or import the root bottom-navigation registry.
- Feature screens remain in their feature. `app/navigation` composes their public
  entry points with application navigation without creating duplicate app screens.
- Files under `screens/` or `components/` (and any `*Screen.tsx`) must not import
  `shared/services/api` or a feature's `services/`; they go through feature hooks.
- A feature `index.ts` must not re-export its services, API modules, or query keys.
- Runtime images and icons live under the repository-root `assets/` tree; icon
  sources there must be SVG.

The standard data flow for remote operations is:

```text
Screen / UI Component
        ↓
Feature Hook (UI contract facade)
        ↓
Feature Service (plain async functions & DTO parsing)
        ↓
Shared HTTP Transport (http-client.ts / apiRequest)
        ↓
Backend
```

The backend base URL comes from `.env.<JUJISTU_ENV>` and is inlined at bundle time;
see `docs/environment-configuration.md`. When no URL is configured, the HTTP client
answers the auth and app-version paths from `shared/services/api/mock-api.ts`.

Run `npm run architecture:check` to enforce these rules. It is also part of
`npm run verify` and therefore the `Quality` CI job.

Navigation conventions and the current route contract are documented in
`docs/navigation.md`.

## State ownership

- **Server State**: Managed exclusively through TanStack Query v5 (`@tanstack/react-query`).
  Query and mutation hooks live in `<feature>/hooks/` and return clean UI contracts.
  Query keys are private inside the feature.
- **Client State**: Local component state (`useState`, `useReducer`) for UI state.
- **Credential Storage**: Access and refresh tokens are stored in `react-native-keychain`
  behind the `tokenManager` abstraction. Credentials must never be stored in Redux
  or TanStack Query cache.
- **On-device preferences**: Non-sensitive state that must survive a restart (read
  notification ids, push subscriptions) uses AsyncStorage inside the owning feature's `services/` (ADR 0023, ADR 0024, ADR 0026).

## Import aliases

Use these aliases when crossing a layer boundary:

- `@jujistu/ui` for the public design-system API
- `@jujistu/app/*`
- `@jujistu/features/*`
- `@jujistu/shared/*`

Relative imports are appropriate inside one small module. Alias resolution is kept
in sync across TypeScript, Metro, and Jest. When an alias changes, update all three
configurations in the same pull request.

`src/ui/index.ts` is the supported UI entry point for application and feature
consumers. It exposes category barrels for atoms, molecules, organisms, and
templates. Internal registries and component recipes remain private to `src/ui`.

## Feature growth

A feature starts with a public `index.ts` and only the folders needed by its current
code. Use `screens/` for feature entry screens, `components/` for feature-owned
visual building blocks and substantial screen regions, `hooks/` for feature
behavior, `services/` for plain async functions that call `apiRequest` and map wire
DTOs (`*-api.types.ts`) to screen models, `types/` for those models, and `data/` for
static content (`*-content.ts`) and pure selectors (`*-selectors.ts`). Add
`services/` only when the feature calls the backend. Do not create a parallel
`sections/` folder, and do not add domain, application, or repository layers.

Runtime visual files are centralized under the repository-root `assets/` tree. Do
not create feature-local or screen-local asset folders under `src`. Raw icon sources
are SVG files under `assets/icons/<category>/`; runtime code consumes their verified
generated glyphs through `AppIcon`. Other imagery is grouped under `assets/image/`,
while application branding remains under `assets/app/`.

Shared code is promoted only after genuine reuse. Reusable visual components belong
to `ui`; non-visual infrastructure, services, configuration, and design tokens
belong to `shared`. Code used by one feature remains owned by that feature even when
it might become reusable later.

## Styling and design tokens

The project uses **NativeWind v4** and **Tailwind CSS v3** as its styling foundation:

- Directives live in `global.css` at the project root.
- Metro processes CSS via `withNativeWind` in `metro.config.js`.
- Design tokens and extended palette are configured in `tailwind.config.js`.
- UI components apply layout, spacing, and typography using utility `className` strings.
- See `docs/adr/0003-nativewind-styling-foundation.md` for architectural context.
