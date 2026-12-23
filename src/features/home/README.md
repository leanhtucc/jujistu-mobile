# home

Home tab (ADR-0011, ADR-0017). `HomeScreen -> useHome -> home-service -> apiRequest`
loads the feed, the banners and a few shop products, one query each. A section whose data
is missing is hidden.

- `HomeScreen` lays out the header, hero carousel, quick actions, upcoming tournament,
  recap, tickets, videos, athlete spotlight, news and products.
- Every tap is reported through an `on*` prop. `src/app/navigation/MainNavigator.tsx`
  decides where it goes (tournament detail, athlete journey, videos, tickets, shop
  tab, missions tab).
- `mode` (`guest` or `authenticated`) is accepted by `HomeScreen` and `HomeQuickActions`
  but not used yet.
- `resolveHome*Geometry` functions are pure layout maths per window width (ADR-0010).
- `onReady` / `onInitialImageSettled` feed the startup readiness signal (ADR-0009). Only the
  first hero slide reports it.
- `originalPrice` of a product is its list price, set only when higher than the selling price.
- `data/home-content.ts` holds the types and the fixed content: quick actions and the
  hero slides shown until the server returns banners. Those
  slides use local images so startup never waits for the network.
- The ticket section shows the sessions passed in `ticketSessions` and is hidden when there
  are none.
