jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/api/keepList-api', () => ({
  getSongKeepLists: jest.fn(),
  addKeepListSongs: jest.fn(() => Promise.resolve()),
  removeKeepListSongs: jest.fn(() => Promise.resolve()),
  createKeepList: jest.fn(),
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import KeepPickerSheet from '../src/components/message/KeepPickerSheet';
import useKeepPickerStore from '../src/store/useKeepPickerStore';
import useKeepListsStore from '../src/store/useKeepListsStore';
import {Modal} from 'react-native';
import {
  addKeepListSongs,
  createKeepList,
  getSongKeepLists,
  removeKeepListSongs,
} from '../src/api/keepList-api';

const list = (id: number) => ({
  keepListId: id,
  name: `l${id}`,
  songCount: 0,
  covers: [],
  isDefault: id === 1,
});

const setup = async (pending?: Promise<number[]>) => {
  act(() => {
    useKeepListsStore.setState({lists: [list(1), list(2)], lastPicked: []});
  });
  (getSongKeepLists as jest.Mock).mockReturnValue(
    pending ?? Promise.resolve([1]),
  );
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<KeepPickerSheet />);
  });
  const result = jest.fn();
  await act(async () => {
    useKeepPickerStore
      .getState()
      .open({songId: 5, mode: 'remove'})
      .then(result);
  });
  const press = (id: string) =>
    act(async () => {
      r.root.findByProps({testID: id}).props.onPress();
    });
  return {press, result, r: r!};
};

jest.setTimeout(30000); // first render cold-starts the transformer
beforeEach(() => jest.clearAllMocks());

it('applies only the differences on done', async () => {
  const {press, result} = await setup();
  await press('keep-row-2');
  await press('keep-row-1');
  await press('keep-done');
  expect(addKeepListSongs).toHaveBeenCalledWith(2, [5]);
  expect(removeKeepListSongs).toHaveBeenCalledWith(1, [5]);
  expect(result).toHaveBeenCalledWith(true);
});

it('finishes false when everything is unchecked', async () => {
  const {press, result} = await setup();
  await press('keep-row-1');
  await press('keep-done');
  expect(removeKeepListSongs).toHaveBeenCalledWith(1, [5]);
  expect(addKeepListSongs).not.toHaveBeenCalled();
  expect(result).toHaveBeenCalledWith(false);
});

it('finishes null on backdrop', async () => {
  const {press, result} = await setup();
  await press('keep-backdrop');
  expect(result).toHaveBeenCalledWith(null);
});

it('ignores done until the current lists have loaded', async () => {
  let resolve!: (ids: number[]) => void;
  const {press, result} = await setup(
    new Promise<number[]>(r => {
      resolve = r;
    }),
  );
  await press('keep-done');
  expect(result).not.toHaveBeenCalled();
  expect(removeKeepListSongs).not.toHaveBeenCalled();
  await act(async () => {
    resolve([1]);
  });
  await press('keep-row-1');
  await press('keep-done');
  expect(removeKeepListSongs).toHaveBeenCalledWith(1, [5]);
  expect(result).toHaveBeenCalledWith(false);
});

it('names a new list inside the same Modal, empty each time', async () => {
  (createKeepList as jest.Mock).mockResolvedValue(list(3));
  const {press, r} = await setup();
  await press('keep-new');
  expect(r.root.findAllByType(Modal)).toHaveLength(1); // iOS: no stacked Modal
  const input = () => r.root.findByProps({testID: 'keep-name-input'});
  await act(async () => input().props.onChangeText('회식'));
  await press('keep-name-submit');
  expect(createKeepList).toHaveBeenCalledWith('회식');
  expect(
    r.root.findByProps({testID: 'keep-row-3'}).props.accessibilityState,
  ).toEqual({checked: true});
  await press('keep-new');
  expect(input().props.value).toBe('');
});

it('ignores close while saving and shows save errors inside the sheet', async () => {
  let reject!: (e: Error) => void;
  (removeKeepListSongs as jest.Mock).mockReturnValueOnce(
    new Promise((_, rj) => {
      reject = rj;
    }),
  );
  const {press, result, r} = await setup();
  await press('keep-row-1');
  await press('keep-done');
  await press('keep-backdrop');
  expect(result).not.toHaveBeenCalled();
  await act(async () => reject(new Error('x')));
  expect(r.root.findByProps({testID: 'keep-error'}).props.children).toBe(
    '저장하지 못했어요. 다시 시도해주세요.',
  );
});
