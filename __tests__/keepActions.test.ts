jest.mock('../src/api/keep-api', () => ({
  postKeep: jest.fn(() => Promise.resolve({})),
  deleteKeep: jest.fn(() => Promise.resolve({})),
  getKeepV2: jest.fn(() =>
    Promise.resolve({data: {songs: [], lastCursor: -1}}),
  ),
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(),
  getKeepListSongs: jest.fn(() =>
    Promise.resolve({data: {songs: [], lastCursor: -1}}),
  ),
}));
jest.mock('../src/api/queryClient', () => ({
  __esModule: true,
  default: {invalidateQueries: jest.fn()},
}));
jest.mock('../src/utils/reminder', () => ({
  onKeepChanged: jest.fn(),
  reminderSheetClosed: jest.fn(() => Promise.resolve()),
}));
const mockLogin = jest.fn(async (_: string) => true);
jest.mock('../src/utils/requireLogin', () => ({
  requireLogin: (where: string) => mockLogin(where),
}));
import {onKeepChanged, reminderSheetClosed} from '../src/utils/reminder';
import {addFirstSongs, addKeep, removeKeep} from '../src/utils/keepActions';
import {deleteKeep, postKeep} from '../src/api/keep-api';
import {getKeepLists} from '../src/api/keepList-api';
import queryClient from '../src/api/queryClient';
import useKeepPickerStore from '../src/store/useKeepPickerStore';

const list = (id: number) => ({
  keepListId: id,
  name: `l${id}`,
  songCount: 0,
  covers: [],
  isDefault: id === 1,
});

beforeEach(() => jest.clearAllMocks());

it('keeps straight into the default list when there is one list', async () => {
  (getKeepLists as jest.Mock).mockResolvedValue([list(1)]);
  await expect(addKeep(5)).resolves.toBe(true);
  expect(postKeep).toHaveBeenCalledWith([5]);
  expect(onKeepChanged).toHaveBeenCalledWith(true);
  expect(useKeepPickerStore.getState().request).toBeNull();
});

it('로그인하지 않고 창을 닫으면 아무것도 담지 않는다', async () => {
  mockLogin.mockResolvedValue(false);
  await expect(addKeep(5)).resolves.toBeNull();
  await expect(addFirstSongs([1, 2])).resolves.toBe(false);
  expect(mockLogin.mock.calls).toEqual([['keep'], ['first_songs']]);
  expect(getKeepLists).not.toHaveBeenCalled();
  expect(postKeep).not.toHaveBeenCalled();
  mockLogin.mockResolvedValue(true);
});

it('빼기는 로그인 없이도 된다', async () => {
  (getKeepLists as jest.Mock).mockResolvedValue([list(1)]);
  await removeKeep(5);
  expect(mockLogin).not.toHaveBeenCalled();
});

it('removes straight when there is one list', async () => {
  (getKeepLists as jest.Mock).mockResolvedValue([list(1)]);
  await expect(removeKeep(5)).resolves.toBe(false);
  expect(deleteKeep).toHaveBeenCalledWith([5]);
  expect(onKeepChanged).toHaveBeenCalledWith(false);
});

it('opens the picker with two lists and returns its result', async () => {
  (getKeepLists as jest.Mock).mockResolvedValue([list(1), list(2)]);
  const p = addKeep(5);
  await new Promise<void>(r => setImmediate(() => r()));
  expect(useKeepPickerStore.getState().request).toEqual({
    songId: 5,
    mode: 'add',
  });
  useKeepPickerStore.getState().finish(true);
  await expect(p).resolves.toBe(true);
  expect(postKeep).not.toHaveBeenCalled();
});

it('opens the picker only after the reminder sheet is gone', async () => {
  (getKeepLists as jest.Mock).mockResolvedValue([list(1), list(2)]);
  let close!: () => void;
  (reminderSheetClosed as jest.Mock).mockReturnValueOnce(
    new Promise<void>(r => (close = r)),
  );
  const flush = () => new Promise<void>(r => setImmediate(() => r()));
  const p = addKeep(5);
  await flush();
  expect(useKeepPickerStore.getState().request).toBeNull();
  close();
  await flush();
  expect(useKeepPickerStore.getState().request).not.toBeNull();
  useKeepPickerStore.getState().finish(null);
  await p;
});

it('returns null when the picker is cancelled', async () => {
  (getKeepLists as jest.Mock).mockResolvedValue([list(1), list(2)]);
  const p = addKeep(5);
  await new Promise<void>(r => setImmediate(() => r()));
  useKeepPickerStore.getState().finish(null);
  await expect(p).resolves.toBeNull();
  expect(onKeepChanged).not.toHaveBeenCalled();
  expect(postKeep).not.toHaveBeenCalled();
});

it('saves the first songs at once and leaves the reminder question for home', async () => {
  await expect(addFirstSongs([1, 2])).resolves.toBe(true);
  expect(postKeep).toHaveBeenCalledTimes(1);
  expect(postKeep).toHaveBeenCalledWith([1, 2]);
  expect(onKeepChanged).toHaveBeenCalledWith(true, true);
  expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
    queryKey: ['keepLists'],
  });
});

it('passes a failed first save on to the caller', async () => {
  (postKeep as jest.Mock).mockRejectedValueOnce(new Error('500'));
  await expect(addFirstSongs([1])).rejects.toThrow('500');
  expect(onKeepChanged).not.toHaveBeenCalled();
});
