# tickets

Pick a session and seats, hold them on the server, pay through SePay, show the QR passes.

```mermaid
flowchart LR
  A[Home: ticket section] --> B[TicketPurchaseScreen]
  B --> C[useTicketPurchase: session, zone, seats]
  C -->|Idempotency-Key| D[Server holds the seats for 15 minutes]
  D --> E[TicketPaymentPanel: SePay WebView]
  E -->|poll the order| F[PAID: TicketPass with QR]
  G[MyTicketsScreen] -->|unpaid order| E
  G --> F
```

- Entry: `TicketPurchaseScreen` (optional `initialSessionId`, `initialZone`),
  `MyTicketsScreen`, and `useTicketHighlights`, which `src/app` passes to Home.
- API: commerce, `/public/ticket-sessions` and `/me/ticket-orders`. The server owns prices,
  seat availability and the ticket codes; the app only shows an estimate before ordering.
- The SePay "success" page is not proof of payment. `useTicketPayment` asks the server until
  the order leaves `PENDING_PAYMENT` (30 seconds), as the shop checkout does.
- A fan can hold one unpaid order. A second one answers `TICKET_ORDER_PENDING` and the
  confirm sheet sends the fan to My Tickets to pay or cancel it.
- The QR holds the ticket code (`VJ-…`), sent by the server only for paid orders. Staff scan
  it with `POST /admin/tickets/check-in`; there is no scanning screen in this app.
- Dates are always shown in Vietnam time, where the events take place.
- See ADR 0022.
