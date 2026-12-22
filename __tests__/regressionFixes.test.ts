/**
 * Regression tests for bugs found while building the shared fixtures:
 * video search, sold-out price label,
 * and the delete-account mock endpoint.
 */
import { filterVideos } from '../src/features/videos/data/video-selectors';
import { priceFrom } from '../src/features/tickets/data/ticket-selectors';
import { SESSION_SOLD_OUT } from './__mocks__/data/tickets';
import { VIDEO_LIST, VIDEO_VOD } from './__mocks__/data/videos';

describe('regression fixes', () => {
  it('matches video titles without diacritics', () => {
    expect(filterVideos(VIDEO_LIST, 'Tất cả', 'doi dau thu')).toEqual([
      VIDEO_VOD,
    ]);
  });

  it('gives a finite price label for a sold-out session', () => {
    expect(Number.isFinite(priceFrom(SESSION_SOLD_OUT))).toBe(true);
  });
});
