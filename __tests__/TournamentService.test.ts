import {
  parseResults,
  parseSchedule,
  parseTournament,
} from '../src/features/tournaments/services/tournament-service';

describe('parseTournament', () => {
  it('maps a public event and takes the status from the server', () => {
    const tournament = parseTournament({
      id: 3,
      name: 'Giải vô địch Quốc gia 2026',
      start_time: '2026-12-09T18:00:00.000Z',
      location_name: 'Cung thể thao',
      location_address: 'Đà Nẵng',
      status: 'UPCOMING',
    });
    // 18:00Z is already 10 Dec in Vietnam (UTC+7).
    expect(tournament).toMatchObject({
      id: '3',
      level: 'Quốc gia',
      status: 'upcoming',
      startDate: '2026-12-10',
      dayRange: '10',
      place: 'Cung thể thao · Đà Nẵng',
      hasFullDetail: false,
    });
  });

  it('rejects a non-object item', () => {
    expect(() => parseTournament(null)).toThrow('Malformed tournament');
  });
});

describe('parseSchedule', () => {
  const match = (id: number, time: string, status: string, red: unknown) => ({
    id,
    time,
    status,
    round_label: 'Tứ kết',
    category_name: 'Gi Nam 62kg',
    red,
    blue: null,
  });

  it('flattens mats into time-ordered rows with a status per match', () => {
    const { days, entriesByDay } = parseSchedule({
      days: [
        {
          date: '2026-11-22',
          slots: [
            {
              name: 'Sàn 1',
              matches: [
                match(491, '15:00', 'SCHEDULED', { name: 'An' }),
                match(490, '14:30', 'FINISHED', { name: 'Bình' }),
              ],
            },
          ],
        },
      ],
    });
    expect(days[0]).toMatchObject({
      dateLabel: '22/11',
      isoDate: '2026-11-22',
    });
    expect(entriesByDay[0].map(e => e.session.time)).toEqual([
      '14:30',
      '15:00',
    ]);
    expect(entriesByDay[0][0]).toMatchObject({
      status: 'done',
      statusLabel: 'ĐÃ XONG',
    });
    expect(entriesByDay[0][1].session.title).toContain('An vs Chưa xác định');
    // Sau khi sắp theo giờ, mỗi dòng vẫn phải giữ đúng mã trận của nó
    expect(entriesByDay[0].map(e => e.match?.id)).toEqual([490, 491]);
    expect(entriesByDay[0][1].match).toEqual({
      id: 491,
      red: 'An',
      blue: 'Chưa xác định',
      category: 'Gi Nam 62kg',
      round: 'Tứ kết',
    });
  });

  it('returns no days when nothing is published', () => {
    expect(parseSchedule({ days: [] }).days).toEqual([]);
  });
});

describe('parseResults', () => {
  it('orders medals, skips divisions without any and ranks the tally', () => {
    const medal = (name: string) => ({ name, unit: `Đoàn ${name}` });
    const { results, medalTable } = parseResults({
      podiums: [
        {
          name: 'Gi Nam 62kg',
          gold: medal('A'),
          silver: null,
          bronze: [medal('C'), medal('D')],
        },
        { name: 'Gi Nữ 57kg', gold: null, silver: null, bronze: [] },
      ],
      tally: [{ name: 'Đoàn A', gold: 1, silver: 0, bronze: 0, total: 1 }],
    });
    expect(results).toHaveLength(1);
    expect(results[0].medals.map(m => `${m.medal} ${m.name}`)).toEqual([
      'HCV A',
      'HCĐ C',
      'HCĐ D',
    ]);
    expect(medalTable).toEqual([
      { rank: 1, team: 'Đoàn A', gold: 1, silver: 0, bronze: 0, total: 1 },
    ]);
  });
});
