# athletes

Athlete directory and an athlete's journey (career, stats, rivals).

```text
AthleteListScreen -> useAthleteList (query + discipline filter) -> Spotlight / Row
        | onSelectAthlete(id)
AthleteJourneyScreen -> useAthleteProfile -> Hero / Stats / Rivals / CareerTimeline
        | onPressVideo -> videos
```

- The spotlight card shows only while no search or filter is active.
- An athlete without a published journey raises a timed notice instead of navigating.
- The list loads 20 athletes at a time (`useInfiniteQuery`); `FlatList` asks for the next page half a
  screen before the end. A failed page keeps the rows already shown and waits for "Thử lại".
- The server does the search (accent-insensitive, name and team), the discipline filter and the order:
  athletes with a photo first, then by name. The app sends the search 300 ms after the last key.
- Data, all through `services/athlete-service.ts`: `/public/athletes`, `/public/athletes/disciplines`
  (filter chips), `/public/athletes/:id`, and `/public/home` for the spotlight, so this screen and Home
  show the same athlete. Belt and milestones are not recorded yet, so the hero hides them. The API
  never returns ID numbers or birth dates.
- Opening a profile counts a step of the "view athletes" mission (`useTrackMission`).
