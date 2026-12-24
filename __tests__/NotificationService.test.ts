import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  addIds,
  formatTimeLabel,
  mergeNotifications,
  selectNotificationEvents,
  selectVisibleNotifications,
} from '../src/features/notifications/data/notification-selectors';
import {
  parseAnnouncements,
  parseNotificationEvents,
} from '../src/features/notifications/services/notification-service';
import {
  loadAccountIds,
  saveAccountIds,
} from '../src/features/notifications/services/notification-id-storage';
import {
  makeAnnouncementDto,
  makeEventDto,
  makeNotification,
  NOTIFICATIONS_NOW as NOW,
} from './__mocks__/data/notifications';

const DAY = 86_400_000;
const [event] = parseNotificationEvents([makeEventDto()]);
const parseOne = (overrides: Record<string, unknown>) =>
  parseAnnouncements([makeAnnouncementDto(overrides)], event)[0];

describe('parseAnnouncements', () => {
  it.each([
    ['SCHEDULE', 'calendarCheck', 'Lịch thi đấu'],
    ['RESULT', 'medal', 'Kết quả'],
    ['GENERAL', 'bellPhosphor', undefined],
    ['RULE', 'bellPhosphor', undefined],
    ['SOMETHING_NEW', 'bellPhosphor', undefined],
  ])('maps %s to its icon and tournament tab', (type, icon, tab) => {
    expect(parseOne({ type })).toMatchObject({
      icon,
      eventName: 'Đại hội',
      target: { type: 'tournament', tournamentId: '41', tab },
    });
  });

  it('opens the athlete only when the news is not about a match', () => {
    expect(parseOne({ athlete_id: 240 }).target).toEqual({
      type: 'athlete',
      athleteId: '240',
    });
    expect(
      parseOne({ type: 'RESULT', athlete_id: 240, match_id: 9 }).target,
    ).toEqual({ type: 'tournament', tournamentId: '41', tab: 'Kết quả' });
  });

  it('rejects a malformed payload', () => {
    expect(() => parseAnnouncements({}, event)).toThrow('Malformed');
    expect(() => parseNotificationEvents(null)).toThrow('Malformed');
  });
});

describe('notification selectors', () => {
  it('keeps running events and events that ended within 30 days', () => {
    const startedDaysAgo = (days: number) =>
      new Date(NOW - days * DAY).toISOString();
    const events = parseNotificationEvents([
      makeEventDto({ id: 1, status: 'LIVE', start_time: startedDaysAgo(60) }),
      makeEventDto({ id: 2, status: 'UPCOMING' }),
      makeEventDto({ id: 3, start_time: startedDaysAgo(29) }),
      makeEventDto({ id: 4, start_time: startedDaysAgo(31) }),
    ]);
    expect(selectNotificationEvents(events, NOW).map(item => item.id)).toEqual([
      '1',
      '2',
      '3',
    ]);
  });

  it('merges lists newest first, drops removed items, then caps at 50', () => {
    const list = (prefix: string, offset: number) =>
      Array.from({ length: 40 }, (_, index) =>
        makeNotification({
          id: `${prefix}${index}`,
          createdAt: NOW - index * 10 - offset,
        }),
      );
    const merged = mergeNotifications([list('a', 5), undefined, list('b', 0)]);
    expect(merged.slice(0, 3).map(item => item.id)).toEqual(['b0', 'a0', 'b1']);
    const visible = selectVisibleNotifications(merged, ['a0']);
    expect(visible).toHaveLength(50);
    expect(visible.slice(0, 2).map(item => item.id)).toEqual(['b0', 'b1']);
  });

  it('adds only new ids and keeps the same array when nothing is new', () => {
    const savedIds = ['x'];
    expect(addIds(savedIds, ['x'])).toBe(savedIds);
    expect(addIds(savedIds, ['x', 'y'])).toEqual(['y', 'x']);
  });

  it('labels time relative to now, then as a date', () => {
    expect(formatTimeLabel(NOW - 5_000, NOW)).toBe('Vừa xong');
    expect(formatTimeLabel(NOW + 5_000, NOW)).toBe('Vừa xong');
    expect(formatTimeLabel(NOW - 5 * 60_000, NOW)).toBe('5 phút trước');
    expect(formatTimeLabel(NOW - DAY + 1, NOW)).toBe('23 giờ trước');
    expect(formatTimeLabel(NOW - 3 * DAY, NOW)).toMatch(/^\d{2}\/12\/2026$/);
    expect(formatTimeLabel(0, NOW)).toBe('');
  });
});

describe('notification id storage', () => {
  beforeEach(() => AsyncStorage.clear());

  it('returns what was saved and survives corrupt data', async () => {
    expect(await loadAccountIds('readIds', 'u1')).toEqual([]);
    await saveAccountIds('readIds', 'u1', ['a', 'b']);
    await saveAccountIds('hiddenIds', 'u1', ['c']);
    expect(await loadAccountIds('readIds', 'u1')).toEqual(['a', 'b']);
    expect(await loadAccountIds('hiddenIds', 'u1')).toEqual(['c']);
    expect(await loadAccountIds('readIds', 'u2')).toEqual([]);
    await AsyncStorage.setItem('notifications.readIds.u1', '{not json');
    expect(await loadAccountIds('readIds', 'u1')).toEqual([]);
  });

  it('ignores a failed write', async () => {
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'));
    await expect(
      saveAccountIds('readIds', 'u1', ['a']),
    ).resolves.toBeUndefined();
  });
});
