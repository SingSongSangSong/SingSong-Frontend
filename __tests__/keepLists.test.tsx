import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import useKeep from '../src/hooks/useKeep';
import useKeepEdit from '../src/hooks/useKeepEdit';
import useKeepSongAddition from '../src/hooks/useKeepSongAddition';
import useKeepV2Store from '../src/store/useKeepV2Store';
import useKeepListsStore from '../src/store/useKeepListsStore';
import useKeepAdditionSongStore from '../src/store/useKeepAdditionSongStore';
import {
  addKeepListSongs,
  deleteKeepList,
  getKeepLists,
  getKeepListSongs,
  removeKeepListSongs,
} from '../src/api/keepList-api';

jest.mock('../src/api/keep-api', () => ({
  getKeepV2: jest.fn(),
  deleteKeep: jest.fn(),
  postKeep: jest.fn(),
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(),
  createKeepList: jest.fn(),
  renameKeepList: jest.fn(),
  deleteKeepList: jest.fn(),
  getKeepListSongs: jest.fn(),
  addKeepListSongs: jest.fn(),
  removeKeepListSongs: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  logRefresh: jest.fn(),
  logTrack: jest.fn(),
  logButtonClick: jest.fn(),
}));
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));

const lists = [
  {keepListId: 1, name: '기본', songCount: 0, covers: [], isDefault: true},
  {keepListId: 2, name: '발라드', songCount: 0, covers: [], isDefault: false},
];
const page = {data: {songs: [], lastCursor: -1}};

let hook: any;
const Probe = ({use}: {use: () => any}) => {
  hook = use();
  return null;
};

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = async (use: () => any) => {
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <Probe use={use} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 50));
  });
  mounted.push(r!);
};

afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
});

beforeEach(() => {
  jest.clearAllMocks();
  (getKeepLists as jest.Mock).mockResolvedValue(lists);
  (getKeepListSongs as jest.Mock).mockResolvedValue(page);
  useKeepV2Store.setState({
    keepList: [],
    isInitialized: false,
    lastCursor: -1,
    selectedFilter: 'recent',
  });
  useKeepListsStore.setState({lists: [], selectedId: 2, lastPicked: []});
});

it('loads the songs of the selected keep list', async () => {
  await mount(useKeep);
  expect(getKeepListSongs).toHaveBeenCalledWith(2, 'recent', -1, 20);
});

it('deleting the selected list falls back to the default one', async () => {
  await mount(useKeep);
  (getKeepLists as jest.Mock).mockResolvedValue([lists[0]]);
  await act(async () => {
    await hook.deleteList(2);
  });
  expect(deleteKeepList).toHaveBeenCalledWith(2);
  expect(hook.selectedId).toBe(1);
});

it('deleting songs removes them from the selected list', async () => {
  await mount(useKeepEdit);
  act(() => hook.handleInCircleButton(10));
  await act(async () => {
    hook.handleConfirmRemove();
  });
  expect(removeKeepListSongs).toHaveBeenCalledWith(2, [10]);
});

it('adding songs adds them to the selected list', async () => {
  useKeepAdditionSongStore.setState({keepAdditionSong: [{songId: 5}] as any});
  const navigation = {goBack: jest.fn()} as any;
  await mount(() => useKeepSongAddition({navigation}));
  await act(async () => {
    hook.handleOnPressComplete();
  });
  expect(addKeepListSongs).toHaveBeenCalledWith(2, [5]);
});

it('setLists drops deleted lists from lastPicked', () => {
  useKeepListsStore.setState({lastPicked: [1, 2, 9]});
  useKeepListsStore.getState().setLists(lists);
  expect(useKeepListsStore.getState().lastPicked).toEqual([1, 2]);
});

it('a failed song delete shows an error toast, not the success one', async () => {
  const Toast = require('react-native-toast-message');
  (removeKeepListSongs as jest.Mock).mockRejectedValueOnce(new Error('x'));
  await mount(useKeepEdit);
  act(() => hook.handleInCircleButton(10));
  await act(async () => {
    await hook.handleConfirmRemove();
  });
  expect(Toast.show).toHaveBeenCalledWith(
    expect.objectContaining({text1: '삭제하지 못했어요. 다시 시도해주세요.'}),
  );
});
