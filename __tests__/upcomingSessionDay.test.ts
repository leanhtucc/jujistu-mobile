import { upcomingSessionDay } from '@jujistu/shared/utils/upcoming-session-day';

describe('upcomingSessionDay', () => {
  it('starts on the next Saturday', () => {
    const tuesday = new Date(2026, 11, 22);
    expect(upcomingSessionDay(0, tuesday)).toEqual({
      date: '26/12',
      dayOfWeek: 'THỨ BẢY',
    });
    expect(upcomingSessionDay(2, tuesday)).toEqual({
      date: '28/12',
      dayOfWeek: 'THỨ HAI',
    });
  });

  it('skips to next week on a Saturday and crosses the year', () => {
    expect(upcomingSessionDay(0, new Date(2026, 11, 26)).date).toBe('02/01');
  });

  it('uses the coming Saturday on a Sunday', () => {
    expect(upcomingSessionDay(0, new Date(2026, 11, 27)).date).toBe('02/01');
  });
});
