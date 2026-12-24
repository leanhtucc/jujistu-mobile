# tournaments

Tournament list and detail (schedule, results, medal table, brackets).

```text
TournamentListScreen -> useTournamentList -> TournamentListItem
        | onSelectTournament(id)
TournamentDetailScreen -> useTournamentDetail -> Hero / Info / tabs
        | onPressAthlete(id) -> athletes     | onPressWatch -> videos
        | follow.onToggle -> push of this event (notifications, wired by the app shell)
        | onPressMatch(matchId)
MatchScoreScreen -> useMatchScore -> match-score-service -> scoring service (HTTP + Socket.IO)
```

- Both hooks accept an injectable `today` (the detail hook also `nowMinutes`) so tests
  do not depend on the real clock; defaults come from `data/tournament-content.ts`.
- Pure derivations (sections, status, days) live in `data/tournament-selectors.ts`.
- Navigation to other features goes out through `on*` callbacks wired in
  `src/app/navigation/MainNavigator.tsx`.
- **Live score:** `useMatchScore` keeps the newest score and connects only while the
  screen is visible and the app is in the foreground. The server drops a viewer when the
  connection is lost, so `watchMatchScore` asks to watch again on every `connect`. The
  winner comes from `result`, never from the totals. Sheets with `approved: false` still
  carry draft points, so totals leave them out.
- **Schedule and results** have no socket: they are fetched again every 5 seconds while
  the detail or score screen is visible (`useLiveRefresh` in `hooks/use-tournaments.ts`).
- **Brackets:** `useTournamentBracket` loads one category at a time, only while the tab
  is open, and reloads every 15 seconds while a match is live. The bracket API always
  sends 0 - 0, so the tab shows how a match was won instead of points; a live match opens
  `MatchScoreScreen`. Byes are listed in one line per round.
- **Server data:** the list, schedule, results and medal table come from
  `/public/events`, brackets from `/public/categories/:id/bracket`. The detail screen
  shows only the tabs that have data.
  Static tournaments in `data/` remain for tests.
