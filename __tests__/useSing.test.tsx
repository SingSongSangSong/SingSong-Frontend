jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/api/explore-api', () => ({
  postSing: jest.fn(),
  deleteSing: jest.fn(),
}));
jest.mock('../src/utils/konoSong', () => ({
  offerKonoSong: jest.fn(),
  dropKonoSongOffer: jest.fn(),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import useSing from '../src/hooks/useSing';
import {deleteSing, postSing} from '../src/api/explore-api';
import {dropKonoSongOffer, offerKonoSong} from '../src/utils/konoSong';

let hook: ReturnType<typeof useSing>;
const Probe = ({initial}: {initial: boolean}) => {
  hook = useSing(3, initial);
  return null;
};
const mount = (initial = false) => {
  act(() => {
    TestRenderer.create(<Probe initial={initial} />);
  });
};
afterEach(() => jest.clearAllMocks());

test('toggle은 불렀어요를 켰다 끈다', async () => {
  mount();
  await act(() => hook.toggle());
  expect(postSing).toHaveBeenCalledWith(3);
  expect(hook.sung).toBe(true);
  expect(offerKonoSong).toHaveBeenCalledWith(3);
  expect(dropKonoSongOffer).not.toHaveBeenCalled();
  await act(() => hook.toggle());
  expect(dropKonoSongOffer).toHaveBeenCalled();
  expect(deleteSing).toHaveBeenCalledWith(3);
  expect(hook.sung).toBe(false);
});

test('실패하면 되돌린다', async () => {
  (postSing as jest.Mock).mockRejectedValueOnce(new Error('x'));
  mount();
  await act(() => hook.toggle());
  expect(hook.sung).toBe(false);
  expect(offerKonoSong).not.toHaveBeenCalled();
});

test('보내는 중 다시 누르면 무시한다', async () => {
  let resolve!: () => void;
  (postSing as jest.Mock).mockReturnValueOnce(
    new Promise<void>(r => {
      resolve = r;
    }),
  );
  mount();
  let first!: Promise<void>;
  act(() => {
    first = hook.toggle();
  });
  await act(() => hook.toggle());
  expect(deleteSing).not.toHaveBeenCalled();
  resolve();
  await act(() => first);
  expect(postSing).toHaveBeenCalledTimes(1);
  expect(hook.sung).toBe(true);
});
