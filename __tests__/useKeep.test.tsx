import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import useKeep from '../src/hooks/useKeep';
import useKeepV2Store from '../src/store/useKeepV2Store';
import {getKeepV2} from '../src/api/keep-api';

jest.mock('../src/api/keep-api', () => ({getKeepV2: jest.fn()}));
jest.mock('../src/utils', () => ({logRefresh: jest.fn()}));

const Probe = () => {
  useKeep();
  return null;
};

const mount = async (client: QueryClient) => {
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 50)); // let the query notify
  });
  return r!;
};

it('a remount (mode switch) does not replay the cached first keep list over the store', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue({
    data: {songs: [], lastCursor: -1},
  });
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  }); // survives the remount like the app's module-level client
  const first = await mount(client);
  expect(useKeepV2Store.getState().isInitialized).toBe(true);

  // a song kept elsewhere (search) is written straight to the store
  const kept = [{songId: 1}] as any;
  act(() => useKeepV2Store.getState().setKeepList(kept));

  await act(async () => first.unmount());
  await mount(client);

  expect(useKeepV2Store.getState().keepList).toEqual(kept);
});
