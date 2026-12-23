# ADR 0025: Adopt the Đại hội X - 2026 theme

- Status: Accepted
- Date: 2026-12-23
- Supplements: ADR 0018 (design system foundation)
- Supersedes: the black background parts of ADR 0009, the ember background of ADR 0017

## Context

The web app already uses the visual identity of the 10th National Sports Games: navy
surfaces, the royal blue hero band, six logo colours and the medal artwork. The mobile app
still used a black, red and orange theme, so the two products looked unrelated.

While porting the theme we also found that bold headings rendered in Roboto on Android.
React Native looks for `<family>_bold.ttf` when `fontWeight` is 700 or more, and falls back
to the system font when the file is missing. The family names used here already carry the
weight.

## Decision

- Semantic tokens now point to the web palette. Layout, fonts, spacing, radii, belt colours
  and icon shapes are unchanged.
- The primary button colour has its own token, `semanticGradients.action.button`, with
  `semanticColors.text.onAction` for its label. The current "gi white" is a temporary choice.
  Checkboxes, radios, toggles and progress bars use `action.primary` (ice blue), because
  a white tick on a white fill would disappear.
- Ice blue marks what can be pressed or is selected, yellow marks small labels, red marks
  errors and live events. Solid red only appears behind white text.
- `AppHeroGlow`, `AppRibbonBar`, `AppMedal` and `AppScreenHero` replace `AppEmberGlow` and the
  splash, login and Home background images.
- On Android `fontWeights.bold` is `400`; the family name selects the bold file.

## Consequences

- Changing the button colour takes an edit in two token files.
- Startup no longer waits for a background image. It waits for the logo, then for the
  layout of the destination and, on Home, the first hero slide.
- The Figma file still shows the previous colours.
