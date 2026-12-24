# missions

Daily and weekly missions, coins, the streak reward and redeeming coins for gifts.

```mermaid
stateDiagram-v2
  [*] --> todo
  todo --> todo: press, busy while content opens, progress + 1
  todo --> claimable: progress reaches target
  claimable --> claimed: press, reward granted
```

- `useMissions` is the state machine; `MissionScreen` only lays out and animates.
- Data: identity `/me/missions?period=DAILY|WEEKLY`, `/me/wallet`, `/me/streak` via
  `services/mission-service.ts`. The server owns progress, rewards and the balance; every claim
  refetches the `['missions']` queries.
- Gifts: `RewardsScreen` and `RedemptionsScreen` use identity `/public/rewards`,
  `/me/rewards/:id/redeem` and `/me/redemptions` via `services/reward-service.ts`. A fan can redeem
  each gift once; the server rechecks coins, stock and expiry, and returns the same code when a
  request is repeated.
- `data/reward-contact.ts` holds the organizer contacts shown with the codes. They are placeholders
  and are shown as text, not links; replace them before release.
- Wallet: `useWallet` is shared with Home through the app shell (`MainNavigator`).
- Pressing a `todo` row opens the action's screen (videos, athletes, shop) via `onOpenAction`;
  actions with no screen yet (rules, live) count one step per day on press.
- Steps are also counted where they happen: `useTrackMission` (shared) on an athlete profile
  open and after 30 s in the video player. Login and purchases are counted by the server.
- Signed-out fans see a sign-in prompt and nothing is requested.
