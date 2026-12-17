import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import useKeep from '../src/hooks/useKeep';
import useKeepV2Store from '../src/store/useKeepV2Store';
import useKeepListsStore from '../src/store/useKeepListsStore';
import {getKeepLists, getKeepListSongs} from '../src/api/keepList-api';

jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(),
  getKeepListSongs: jest.fn(),
}));
jest.mock('../src/utils', () => ({logRefresh: jest.fn()}));

const Probe = () => {
  useKeep();
  return null;
};

const mounted: TestRenderer.ReactTestRenderer[] = [];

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
  mounted.push(r!);
  return r!;
};

const newClient = () =>
  new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });

afterEach(() => {
  // 테스트가 끝나도 남은 트리가 다음 테스트의 스토어 변경을 받지 않게 한다
  act(() => mounted.splice(0).forEach(r => r.unmount()));
});

beforeEach(() => {
  jest.clearAllMocks();
  (getKeepLists as jest.Mock).mockResolvedValue([
    {keepListId: 1, name: '기본', songCount: 0, covers: [], isDefault: true},
  ]);
  useKeepListsStore.setState({lists: [], selectedId: null});
  useKeepV2Store.setState({
    keepList: [],
    isInitialized: false,
    lastCursor: -1,
  });
});

it('the first load writes the list and the cursor to the store', async () => {
  (getKeepListSongs as jest.Mock).mockResolvedValue({
    data: {songs: [{songId: 1}, {songId: 2}], lastCursor: 7},
  });
  await mount(newClient());

  expect(useKeepV2Store.getState().keepList).toEqual([
    {songId: 1},
    {songId: 2},
  ]);
  expect(useKeepV2Store.getState().lastCursor).toBe(7);
});

it('with the store not initialized, a remount applies the fresh response over the cached one', async () => {
  const client = newClient();
  (getKeepListSongs as jest.Mock).mockResolvedValue({
    data: {songs: [{songId: 1}], lastCursor: 1},
  });
  const first = await mount(client);
  await act(async () => first.unmount());

  useKeepV2Store.setState({keepList: [], isInitialized: false, lastCursor: -1});
  (getKeepListSongs as jest.Mock).mockResolvedValue({
    data: {songs: [{songId: 9}], lastCursor: 9},
  });
  await mount(client);

  expect(getKeepListSongs).toHaveBeenCalledTimes(2);
  expect(useKeepV2Store.getState().keepList).toEqual([{songId: 9}]);
  expect(useKeepV2Store.getState().lastCursor).toBe(9);
});

it('a remount (mode switch) does not replay the cached first keep list over the store', async () => {
  (getKeepListSongs as jest.Mock).mockResolvedValue({
    data: {songs: [], lastCursor: -1},
  });
  const client = newClient(); // survives the remount like the app's module-level client
  const first = await mount(client);
  expect(useKeepV2Store.getState().isInitialized).toBe(true);

  // a song kept elsewhere (search) is written straight to the store
  const kept = [{songId: 1}] as any;
  act(() => useKeepV2Store.getState().setKeepList(kept));

  await act(async () => first.unmount());
  await mount(client);

  expect(useKeepV2Store.getState().keepList).toEqual(kept);
});
