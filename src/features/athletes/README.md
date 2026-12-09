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
- Filtering logic lives in `data/athlete-selectors.ts`.
- Data: competition `/public/athletes` (one page of 100) and `/public/athletes/:id` via
  `services/athlete-service.ts`. Discipline chips come from the organiser's discipline codes;
  the spotlight is the athlete with the most gold medals. Belt, photo and milestones are not
  recorded yet, so the hero hides them. The API never returns ID numbers or birth dates.
- Opening a profile counts a step of the "view athletes" mission (`useTrackMission`).
