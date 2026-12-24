# shop

Browse the commerce catalogue and keep a server-side cart.

```mermaid
flowchart LR
  A[ShopScreen] --> B[useShop]
  B -->|GET /public/products| C[ShopProductCard]
  C -->|press| D[ShopProductSheet: variant + quantity]
  C -->|quick add, one variant| E[PUT /me/cart/items/:variantId]
  D --> E
  E --> F[ShopCartSheet: server totals]
  F -->|onCheckout| G[ShopCheckoutScreen: delivery form]
  G -->|POST /me/orders + Idempotency-Key| H[POST /checkout -> SePay WebView]
  H -->|return URL| I[poll GET /me/orders/:code -> PAID / CANCELLED]
```

- Backend: `docs` from `api-commerce-user.md`; routes live in `COMMERCE_API_PATHS`.
- The unit sold is a **variant** (`variants[].id`), never the product id. Cart routes return
  the whole cart, so the UI redraws from the response; quantity is absolute (0 removes).
- `available: false` lines cost nothing and block checkout until removed.
- Category chips became tag chips (HOT / POPULAR / NEW); the API has no categories. Tickets
  are not sold here, the tickets feature owns them.
- The WebView `success` page does not mean paid: after it closes the hook polls the order every
  2 s (max 30 s). Retrying after a failed checkout reuses the created order, never a second one.
- The delivery form starts with the name, phone and address of the latest order (`GET /me/orders`,
  one item), else the profile name and phone. Edited fields are never overwritten, the note is not
  reused, and nothing is stored on the device.
- Orders: `ShopOrdersScreen` (GET /me/orders, paged) -> `ShopOrderDetailScreen` (status, items, delivery; pay again, cancel while unpaid, "Đã nhận hàng" when DELIVERED). Paying an existing order reuses `ShopCheckoutScreen` with `orderCode`.
- `getProductApi` (GET /public/products/:id) exists in the service but no screen uses it: the list already carries every field.
- Needs `react-native-webview` (native; rebuild the app after installing).
