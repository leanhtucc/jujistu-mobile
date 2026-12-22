# ADR 0022: Sell tickets through the commerce API

- Status: Accepted
- Date: 2026-12-22
- Supersedes: the ticket parts of ADR 0019 (timer payment, in-memory ticket store)

## Context

Tickets were a prototype: static sessions, a timer instead of a payment, and a decorative
QR. The commerce service now sells tickets, using the SePay flow the shop already uses.

## Decision

- The tickets feature reads sessions, seats and orders from the commerce API. The server
  holds seats for 15 minutes and decides who gets a seat.
- Payment opens the SePay form in the existing WebView. A ticket is shown only after the
  server reports the order as `PAID`.
- `qrcode-generator` (MIT, no dependencies, no native code) builds the QR matrix, drawn with
  `react-native-svg`. Writing our own encoder would be more code to maintain, and a wrong
  QR is only noticed at the gate.
- Home does not import the tickets feature. `MainNavigator` passes it the sessions from
  `useTicketHighlights`; with nothing on sale the section is hidden.
- The payment countdown moved from shop to `@jujistu/ui` so both features share it.

## Consequences

- The app needs a commerce release with the ticket tables. Against an older server the
  ticket screen shows a load error and Home hides the section.
- A ticket needs a connection the first time it is opened after a restart; codes are not
  stored on the device.
