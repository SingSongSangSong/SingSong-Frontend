jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/api/unknown-api', () => ({
  postUnknown: jest.fn(),
  deleteUnknown: jest.fn(),
}));
jest.mock('../src/api/queryClient', () => ({
  __esModule: true,
  default: {invalidateQueries: jest.fn()},
}));
const mockGoLogin = jest.fn();
let mockGuest: boolean | null = false;
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: mockGuest, goLogin: mockGoLogin}),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import Toast from 'react-native-toast-message';
import useUnknown from '../src/hooks/useUnknown';
import {deleteUnknown, postUnknown} from '../src/api/unknown-api';
import queryClient from '../src/api/queryClient';

let hook: ReturnType<typeof useUnknown>;
const Probe = ({initial}: {initial: boolean}) => {
  hook = useUnknown(3, initial);
  return null;
};
const mount = (initial = false) => {
  act(() => {
    TestRenderer.create(<Probe initial={initial} />);
  });
};
beforeEach(() => {
  mockGuest = false;
});
afterEach(() => jest.clearAllMocks());

test('toggle은 몰라요를 켰다 끄고 목록을 무효화한다', async () => {
  mount();
  await act(() => hook.toggle());
  expect(postUnknown).toHaveBeenCalledWith(3);
  expect(hook.unknown).toBe(true);
  await act(() => hook.toggle());
  expect(deleteUnknown).toHaveBeenCalledWith(3);
  expect(hook.unknown).toBe(false);
  for (const k of ['explore', 'keepListRecommend', 'unknownSongs', 'pick', 'singNow']) {
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({queryKey: [k]});
  }
});

test('실패하면 되돌리고 토스트를 띄운다', async () => {
  (postUnknown as jest.Mock).mockRejectedValueOnce(new Error('x'));
  mount();
  await act(() => hook.toggle());
  expect(hook.unknown).toBe(false);
  expect(Toast.show).toHaveBeenCalled();
  expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
});

test('게스트면 서버를 부르지 않고 로그인으로 보낸다', async () => {
  mockGuest = true;
  mount();
  await act(() => hook.toggle());
  expect(postUnknown).not.toHaveBeenCalled();
  expect(mockGoLogin).toHaveBeenCalled();
  expect(hook.unknown).toBe(false);
});
