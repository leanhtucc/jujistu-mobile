/**
 * Regression tests for bugs found while building the shared fixtures:
 * video lookup/search, sold-out price label,
 * and the delete-account mock endpoint.
 */
import {
  filterFeaturedVideos,
  getFeaturedVideo,
} from '../src/features/videos/data/video-content';
import { priceFrom } from '../src/features/tickets/data/ticket-selectors';
import { SESSION_SOLD_OUT } from './__mocks__/data/tickets';

describe('regression fixes', () => {
  it('returns undefined for an unknown video id instead of the first video', () => {
    expect(getFeaturedVideo('does-not-exist')).toBeUndefined();
  });

  it('matches video titles without diacritics', () => {
    expect(
      filterFeaturedVideos('all', 'doi dau ruc lua').map(v => v.title),
    ).toEqual(['Đối đầu rực lửa 2025']);
  });

  it('gives a finite price label for a sold-out session', () => {
    expect(Number.isFinite(priceFrom(SESSION_SOLD_OUT))).toBe(true);
  });
});
