import {
  parseBanners,
  parseHomeFeed,
  parseHomeProducts,
} from '../src/features/home/services/home-service';

describe('parseHomeFeed', () => {
  it('hides every section the server has no data for', () => {
    expect(
      parseHomeFeed({
        upcoming_event: null,
        recent_recap: null,
        athlete_spotlight: null,
        featured_videos: [],
        news: [],
      }),
    ).toEqual({
      upcoming: null,
      recap: null,
      spotlight: null,
      videos: [],
      news: [],
    });
    expect(() => parseHomeFeed(null)).toThrow('Malformed home feed');
  });

  it('keeps the server ids used for navigation', () => {
    const feed = parseHomeFeed({
      recent_recap: { event_id: 17, name: 'Giải A', standings: [{ rank: 1 }] },
      athlete_spotlight: {
        id: 240,
        full_name: 'An',
        avatar_url: null,
        finished_matches: 2,
        gold_medals: 1,
        first_year: 2026,
      },
      news: [
        { id: 'n1', type: 'RESULT', event_id: 41, athlete_id: null },
        { id: 'n2', type: 'GENERAL', event_id: 41, athlete_id: 7 },
      ],
    });
    expect(feed.recap?.id).toBe('17');
    expect(feed.spotlight).toMatchObject({
      id: '240',
      career: 'Từ 2026 · 2 trận · 1 HCV',
      image: undefined,
    });
    expect(feed.news).toEqual([
      expect.objectContaining({
        tournamentId: '41',
        athleteId: undefined,
        isResult: true,
        category: 'KẾT QUẢ',
      }),
      expect.objectContaining({ athleteId: '7', isResult: false }),
    ]);
  });
});

describe('parseHomeProducts', () => {
  it.each([
    [520000, 520000],
    [2000, undefined],
    [1000, undefined],
    [null, undefined],
  ])(
    'keeps display_price %s only above the selling price',
    (display_price, originalPrice) => {
      const [product] = parseHomeProducts({
        items: [{ id: 5, name: 'Gi', default_price: 2000, display_price }],
      });
      expect(product).toMatchObject({ id: '5', price: 2000 });
      expect(product.originalPrice).toBe(originalPrice);
    },
  );
});

describe('parseBanners', () => {
  it.each([
    ['https://example.test/a', { type: 'url', url: 'https://example.test/a' }],
    ['/giai/41', { type: 'tournament', id: '41' }],
    ['/vdv/240', { type: 'athlete', id: '240' }],
    ['/cua-hang', { type: 'shop' }],
    ['/video', { type: 'videos' }],
    ['/giai', undefined],
    ['ftp://example.test', undefined],
    [null, undefined],
  ])('maps link %s', (link_url, link) => {
    expect(
      parseBanners([
        { id: 'b', image_url: 'https://x.test/b.jpg', link_url },
      ])[0].link,
    ).toEqual(link);
  });
});
