import {
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { useShopCheckout } from '../src/features/shop/hooks/use-shop-checkout';
import * as shopService from '../src/features/shop/services/shop-service';

jest.mock('../src/features/shop/services/shop-service', () => ({
  getCartApi: jest.fn(() => new Promise(() => undefined)),
  listOrdersApi: jest.fn(),
}));

const service = shopService as jest.Mocked<typeof shopService>;
const delivery = {
  fullName: 'Bình',
  phone: '0987654321',
  address: '5 Hàng Bài',
  note: '',
};

let lastDelivery: ReturnType<typeof useShopCheckout>['lastDelivery'];

function Probe() {
  lastDelivery = useShopCheckout().lastDelivery;
  return null;
}

/** Mount hook; `act` chờ luôn kết quả query vì notifyManager báo đồng bộ. */
async function mountHook(queryClient: QueryClient) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  return tree;
}

beforeAll(() => {
  notifyManager.setScheduler(fn => fn());
});

describe('useShopCheckout', () => {
  it('drops the last delivery on unmount, so the next account never gets it', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    service.listOrdersApi.mockResolvedValueOnce({
      items: [{ delivery }],
      total: 1,
      page: 1,
      limit: 1,
    } as unknown as Awaited<ReturnType<typeof shopService.listOrdersApi>>);
    const first = await mountHook(queryClient);
    expect(lastDelivery).toEqual(delivery);
    act(() => first.unmount());
    await new Promise<void>(done => setTimeout(done, 0));

    service.listOrdersApi.mockReturnValueOnce(new Promise(() => undefined));
    const second = await mountHook(queryClient);
    expect(lastDelivery).toBeNull();
    act(() => second.unmount());
    queryClient.clear();
  });
});
