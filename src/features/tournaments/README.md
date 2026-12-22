# tournaments

Tournament list and detail (schedule, results, medal table).

```text
TournamentListScreen -> useTournamentList -> TournamentListItem
        | onSelectTournament(id)
TournamentDetailScreen -> useTournamentDetail -> Hero / Info / tabs
        | onPressAthlete(id) -> athletes     | onPressWatch -> videos
        | reminder.onToggle -> push of this event (notifications, wired by the app shell)
```

- Both hooks accept an injectable `today` (the detail hook also `nowMinutes`) so tests
  do not depend on the real clock; defaults come from `data/tournament-content.ts`.
- Pure derivations (sections, status, days) live in `data/tournament-selectors.ts`.
- Navigation to other features goes out through `on*` callbacks wired in
  `src/app/navigation/MainNavigator.tsx`.
- **Server data:** the list, schedule, results and medal table come from
  `/public/events`. The detail screen shows only the tabs the server has data for.
  Static tournaments in `data/` remain for tests.
