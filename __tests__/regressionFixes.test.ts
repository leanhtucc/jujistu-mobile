/**
 * Regression tests for bugs found while building the shared fixtures:
 * video lookup/search, cart clamping and badge count, sold-out price label,
 * and the delete-account mock endpoint.
 */
import {
  filterFeaturedVideos,
  getFeaturedVideo,
} from '../src/features/videos/data/video-content';
import {
  addToCart,
  countItems,
} from '../src/features/shop/data/shop-selectors';
import { MAX_LINE_QUANTITY } from '../src/features/shop/data/shop-content';
import { priceFrom } from '../src/features/tickets/data/ticket-selectors';
import { AUTH_API_PATHS } from '@jujistu/shared/services/api/paths';
import {
  hasMockApiResponse,
  mockApiRequest,
} from '@jujistu/shared/services/api/mock-api';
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

  it('clamps a new cart line to the maximum quantity', () => {
    const lines = addToCart([], {
      productId: 'rash',
      size: 'M',
      quantity: MAX_LINE_QUANTITY + 5,
    });
    expect(lines[0].quantity).toBe(MAX_LINE_QUANTITY);
  });

  it('ignores lines for unknown products in the badge count', () => {
    expect(
      countItems([
        { productId: 'rash', size: 'M', quantity: 2 },
        { productId: 'gone', size: 'M', quantity: 5 },
      ]),
    ).toBe(2);
  });

  it('gives a finite price label for a sold-out session', () => {
    expect(Number.isFinite(priceFrom(SESSION_SOLD_OUT))).toBe(true);
  });

  it('serves a mock response for delete-account', async () => {
    expect(hasMockApiResponse(AUTH_API_PATHS.deleteAccount)).toBe(true);
    await expect(
      mockApiRequest(AUTH_API_PATHS.deleteAccount),
    ).resolves.toMatchObject({ success: true });
  });
});
