/** Athlete list service: the query it sends and how it maps each answer. */
import { apiRequest } from '@jujistu/shared/services/api';

import {
  getSpotlightAthleteApi,
  listAthleteDisciplinesApi,
  listAthletesApi,
} from '../src/features/athletes/services/athlete-service';

jest.mock('@jujistu/shared/services/api', () => ({
  ...jest.requireActual('@jujistu/shared/services/api'),
  apiRequest: jest.fn(),
}));

const request = apiRequest as jest.Mock;
const ATHLETES = '/api/competition/public/athletes';
const WIRE = {
  id: 7,
  full_name: 'Trần Đức Anh',
  club_name: 'CLB Sen Trắng',
  avatar_url: 'https://example.test/anh.jpg',
  gold_medals: 2,
};

beforeEach(() => request.mockReset());

it('asks for 20 athletes and leaves empty filters out of the query', async () => {
  request.mockResolvedValue({ items: [WIRE], total: 308 });
  const page = await listAthletesApi({ page: 3, search: '', discipline: '' });
  expect(request.mock.calls[0][0]).toBe(`${ATHLETES}?page=3&limit=20`);
  expect(page).toMatchObject({ page: 3, limit: 20, total: 308 });
  expect(page.items[0]).toMatchObject({
    id: '7',
    name: 'Trần Đức Anh',
    avatarUrl: 'https://example.test/anh.jpg',
  });
});

it('encodes the search text and the discipline', async () => {
  request.mockResolvedValue({ items: [], total: 0 });
  await listAthletesApi({ page: 1, search: 'đức & anh', discipline: 'JJ_GI' });
  expect(request.mock.calls[0][0]).toBe(
    `${ATHLETES}?page=1&limit=20&search=${encodeURIComponent(
      'đức & anh',
    )}&discipline=JJ_GI`,
  );
});

it('names the disciplines for the filter chips', async () => {
  request.mockResolvedValue(['FIGHTING_YOUTH', 'JJ_NOGI', 5]);
  expect(await listAthleteDisciplinesApi()).toEqual([
    { code: 'FIGHTING_YOUTH', label: 'Fighting Youth' },
    { code: 'JJ_NOGI', label: 'Jiu-Jitsu NoGi' },
  ]);
});

it('takes the spotlight athlete from the home feed', async () => {
  request.mockResolvedValueOnce({ athlete_spotlight: WIRE });
  expect(await getSpotlightAthleteApi()).toMatchObject({
    id: '7',
    goldMedals: 2,
    hasProfile: true,
  });
  request.mockResolvedValueOnce({ athlete_spotlight: null });
  expect(await getSpotlightAthleteApi()).toBeNull();
});
