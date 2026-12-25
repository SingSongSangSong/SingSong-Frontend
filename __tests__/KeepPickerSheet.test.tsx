jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/api/keepList-api', () => ({
  getSongKeepLists: jest.fn(),
  addKeepListSongs: jest.fn(() => Promise.resolve()),
  removeKeepListSongs: jest.fn(() => Promise.resolve()),
  createKeepList: jest.fn(),
  getKeepListSlots: jest.fn(() =>
    Promise.resolve({
      used: 1,
      allowed: 2,
      ratedKonos: 5,
      konosPerSlot: 5,
      nextSlotIn: 5,
    }),
  ),
}));
jest.mock('../src/navigations/rootNavigation', () => ({
  navigateToKonoMap: jest.fn(),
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
  getKeepListSlots,
  getSongKeepLists,
  removeKeepListSongs,
} from '../src/api/keepList-api';
import {navigateToKonoMap} from '../src/navigations/rootNavigation';

const full = {
  used: 2,
  allowed: 2,
  ratedKonos: 7,
  konosPerSlot: 5,
  nextSlotIn: 3,
};
const limitText = '코노 3곳 더 평가하면 보관함을 하나 더 만들 수 있어요 (2/5)';

const list = (id: number) => ({
  keepListId: id,
  name: `l${id}`,
  songCount: 0,
  covers: [],
  isDefault: id === 1,
  isPublic: false,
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
  expect(r.root.findByProps({testID: 'keep-public-switch'}).props.value).toBe(
    true,
  );
  const input = () => r.root.findByProps({testID: 'keep-name-input'});
  await act(async () => input().props.onChangeText('회식'));
  await press('keep-name-submit');
  // public by default, with the switch that says so on the same sheet
  expect(createKeepList).toHaveBeenCalledWith('회식', true);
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

it('at the limit, new shows konos left and opens the kono map', async () => {
  (getKeepListSlots as jest.Mock).mockResolvedValueOnce(full);
  const {press, result, r} = await setup();
  await press('keep-new');
  expect(r.root.findAllByProps({testID: 'keep-name-input'})).toHaveLength(0);
  expect(r.root.findByProps({testID: 'keep-slot-limit'}).props.children).toBe(
    limitText,
  );
  await press('keep-slot-map');
  expect(result).toHaveBeenCalledWith(null);
  expect(navigateToKonoMap).toHaveBeenCalled();
});

it('a limit 400 on create switches to the limit view', async () => {
  (createKeepList as jest.Mock).mockRejectedValueOnce({
    response: {status: 400, data: {data: full}},
  });
  const {press, r} = await setup();
  await press('keep-new');
  await act(async () =>
    r.root.findByProps({testID: 'keep-name-input'}).props.onChangeText('셋째'),
  );
  await press('keep-name-submit');
  expect(r.root.findByProps({testID: 'keep-slot-limit'}).props.children).toBe(
    limitText,
  );
});
