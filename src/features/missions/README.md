# missions

Daily and weekly missions, coins and the streak reward.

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
  refetches the `['missions']` queries. Coins are display-only.
- Wallet: `useWallet` is shared with Home through the app shell (`MainNavigator`).
- Pressing a `todo` row opens the action's screen (videos, athletes, shop) via `onOpenAction`;
  actions with no screen yet (rules, live) count one step per day on press.
- Steps are also counted where they happen: `useTrackMission` (shared) on an athlete profile
  open and after 30 s in the video player. Login and purchases are counted by the server.
- Signed-out fans see a sign-in prompt and nothing is requested.
