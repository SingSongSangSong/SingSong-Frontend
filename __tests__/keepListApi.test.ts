import axiosInstance from '../src/api/axiosIns';
import {
  addKeepListSongs,
  createKeepList,
  deleteKeepList,
  getKeepListRecommend,
  getKeepListSongs,
  getKeepLists,
  getSongKeepLists,
  removeKeepListSongs,
  renameKeepList,
} from '../src/api/keepList-api';
import {deleteSing, getExplore, postSing} from '../src/api/explore-api';
import useKeepListsStore from '../src/store/useKeepListsStore';

jest.mock('../src/api/axiosIns', () => ({
  __esModule: true,
  default: {get: jest.fn(), delete: jest.fn(), post: jest.fn(), patch: jest.fn()},
}));

const m = axiosInstance as unknown as Record<string, jest.Mock>;

beforeEach(() => {
  Object.values(m).forEach(f => f.mockReset());
  Object.values(m).forEach(f => f.mockResolvedValue({data: {data: 'X'}}));
});

test('keep list CRUD', async () => {
  expect(await getKeepLists()).toBe('X');
  expect(m.get).toHaveBeenCalledWith('v1/keep-lists');
  await createKeepList('a');
  expect(m.post).toHaveBeenCalledWith('v1/keep-lists', {name: 'a'});
  await renameKeepList(3, 'b');
  expect(m.patch).toHaveBeenCalledWith('v1/keep-lists/3', {name: 'b'});
  await deleteKeepList(3);
  expect(m.delete).toHaveBeenCalledWith('v1/keep-lists/3');
});

test('keep list songs', async () => {
  m.get.mockResolvedValue({data: {data: {songs: [], lastCursor: 1}}});
  expect(await getKeepListSongs(3, 'recent', -1, 20)).toEqual({
    data: {songs: [], lastCursor: 1},
  });
  expect(m.get).toHaveBeenCalledWith('v1/keep-lists/3/songs', {
    params: {filter: 'recent', size: 20},
  });
  await getKeepListSongs(3, 'old', 5, 20);
  expect(m.get).toHaveBeenLastCalledWith('v1/keep-lists/3/songs', {
    params: {filter: 'old', size: 20, cursor: 5},
  });
  await addKeepListSongs(3, [7]);
  expect(m.post).toHaveBeenCalledWith('v1/keep-lists/3/songs', {songIds: [7]});
  await removeKeepListSongs(3, [7]);
  expect(m.delete).toHaveBeenCalledWith('v1/keep-lists/3/songs', {
    data: {songIds: [7]},
  });
});

test('song keep lists and recommend unwrap', async () => {
  m.get.mockResolvedValue({data: {data: {keepListIds: [1, 2]}}});
  expect(await getSongKeepLists(9)).toEqual([1, 2]);
  expect(m.get).toHaveBeenCalledWith('v1/songs/9/keep-lists');
  m.get.mockResolvedValue({data: {data: {songs: ['s']}}});
  expect(await getKeepListRecommend(3)).toEqual(['s']);
  expect(m.get).toHaveBeenLastCalledWith('v1/keep-lists/3/recommend');
});

test('explore and sing', async () => {
  await getExplore();
  expect(m.get).toHaveBeenCalledWith('v1/explore');
  await postSing(9);
  expect(m.post).toHaveBeenCalledWith('v1/songs/9/sing');
  await deleteSing(9);
  expect(m.delete).toHaveBeenCalledWith('v1/songs/9/sing');
});

test('store falls back to default list', () => {
  const l = (id: number, isDefault: boolean) => ({
    keepListId: id,
    name: 'n',
    songCount: 0,
    covers: [],
    isDefault,
  });
  const s = useKeepListsStore.getState();
  s.setLists([l(1, true), l(2, false)]);
  expect(useKeepListsStore.getState().selectedId).toBe(1);
  useKeepListsStore.getState().select(2);
  useKeepListsStore.getState().setLists([l(1, true)]);
  expect(useKeepListsStore.getState().selectedId).toBe(1);
  useKeepListsStore.getState().reset();
  expect(useKeepListsStore.getState().lists).toEqual([]);
  expect(useKeepListsStore.getState().selectedId).toBeNull();
});
