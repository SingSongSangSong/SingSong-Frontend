import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SplashScreen from '../src/screens/splash/SplashScreen';
import {startVisitor} from '../src/utils/login';
import {saveGuestSongs, sendGuestSongs} from '../src/utils/guestSongs';
import {tellSessionEnded} from '../src/utils/session';

const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: async (k: string, v: string) => void mockStore.set(k, v),
  getItem: async (k: string) => mockStore.get(k) ?? null,
  removeItem: async (k: string) => void mockStore.delete(k),
}));
jest.mock('../src/utils/login', () => ({startVisitor: jest.fn()}));
jest.mock('../src/utils/guestSongs', () => ({
  saveGuestSongs: jest.fn(),
  sendGuestSongs: jest.fn(),
}));
jest.mock('../src/utils/session', () => ({tellSessionEnded: jest.fn()}));
const visitor = startVisitor as jest.Mock;
// 이 폰에 남아 있던 로그인
const had = (isGuest: boolean) => {
  mockStore.set('REFRESH_TOKEN', 'r');
  mockStore.set('isGuest', JSON.stringify(isGuest));
};

const mockToken = jest.fn();
const mockVersion = jest.fn();
const mockInit = {
  getIsValidToken: mockToken,
  versionCheck: mockVersion,
  setIsModalVisible: jest.fn(),
  handleOnCancelButton: jest.fn(),
  isForced: false,
  forceUpdateMessage: {},
  optionalUpdateMessage: {},
};
jest.mock('../src/hooks/useInit', () => ({
  __esModule: true,
  default: () => mockInit,
}));
jest.mock('../src/components', () => ({
  CustomModal: 'CustomModal',
  InfoModal: 'InfoModal',
}));
jest.mock('../src/assets/svg/singsongsangsong.svg', () => 'Svg');

let tree: TestRenderer.ReactTestRenderer | undefined;
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockStore.clear();
  visitor.mockResolvedValue(undefined);
  (saveGuestSongs as jest.Mock).mockResolvedValue([]);
  (sendGuestSongs as jest.Mock).mockResolvedValue(undefined);
  mockToken.mockResolvedValue(false);
  mockVersion.mockResolvedValue(true);
});
afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
});

const open = async () => {
  const navigation = {replace: jest.fn()} as any;
  await act(async () => {
    tree = TestRenderer.create(
      <SplashScreen navigation={navigation} route={{} as any} />,
    );
  });
  return navigation;
};
const wait = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const ONBOARDING = ['Onboarding', {from: 'signup'}];

it('처음 켠 사람은 로그인 화면 없이 온보딩으로, 다음부터는 홈으로 간다', async () => {
  const first = await open();
  expect(first.replace).not.toHaveBeenCalled(); // 로고는 보여 준다
  await wait(1000);
  expect(visitor).toHaveBeenCalledTimes(1);
  expect(first.replace.mock.calls).toEqual([ONBOARDING]);
  act(() => tree?.unmount());

  const again = await open(); // 로그아웃하고 다시 시작
  await wait(1000);
  expect(again.replace.mock.calls).toEqual([['Main']]);
});

it('쓰던 회원은 1초 안에 홈으로 가고 온보딩을 다시 보지 않는다', async () => {
  had(false);
  mockToken.mockResolvedValue(true);
  const navigation = await open();
  await wait(1000);
  expect(navigation.replace.mock.calls).toEqual([['Main']]);
  expect(visitor).not.toHaveBeenCalled();
  expect(sendGuestSongs).toHaveBeenCalled(); // 못 옮긴 곡이 있으면 다시
  expect(await AsyncStorage.getItem('ONBOARDING_SEEN')).toBe('1');
});

it('쓰던 게스트는 담은 곡을 폰에 적어 둔다', async () => {
  had(true);
  mockToken.mockResolvedValue(true);
  (saveGuestSongs as jest.Mock).mockRejectedValue(new Error('500'));
  const navigation = await open();
  await wait(1000);
  expect(saveGuestSongs).toHaveBeenCalled();
  expect(navigation.replace.mock.calls).toEqual([['Main']]);
});

it('회원의 로그인이 끝났으면 알리고 로그인 화면을 연다', async () => {
  had(false);
  const navigation = await open();
  await wait(1000);
  expect(tellSessionEnded).toHaveBeenCalled();
  expect(navigation.replace.mock.calls).toEqual([['Login']]);
  expect(visitor).not.toHaveBeenCalled();
});

it('게스트의 토큰이 끝났으면 조용히 새로 시작한다', async () => {
  had(true);
  const navigation = await open();
  await wait(1000);
  expect(tellSessionEnded).not.toHaveBeenCalled();
  expect(visitor).toHaveBeenCalled();
  expect(navigation.replace.mock.calls).toEqual([['Main']]);
});

it('버전 확인이 늦으면 끝날 때까지 기다린다', async () => {
  mockVersion.mockImplementation(
    () => new Promise(r => setTimeout(() => r(true), 1500)),
  );
  const navigation = await open();
  await wait(1400);
  expect(navigation.replace).not.toHaveBeenCalled();
  await wait(200);
  expect(navigation.replace.mock.calls).toEqual([ONBOARDING]);
});

it('업데이트가 필요하면 넘어가지 않고 창을 띄운다', async () => {
  mockVersion.mockResolvedValue(false);
  const navigation = await open();
  await wait(3000);
  expect(navigation.replace).not.toHaveBeenCalled();
  expect(mockInit.setIsModalVisible).toHaveBeenCalledWith(true);
});

// 로그인한 사람이 "나중에"를 누르면 로그인 화면이 아니라 홈으로
it('토큰 확인이 늦어도 업데이트 창은 그 뒤에 뜬다', async () => {
  mockToken.mockImplementation(
    () => new Promise(r => setTimeout(() => r(true), 2000)),
  );
  mockVersion.mockResolvedValue(false);
  const navigation = await open();
  await wait(1900);
  expect(mockInit.setIsModalVisible).not.toHaveBeenCalled();
  await wait(200);
  await act(async () =>
    tree!.root.findByType('CustomModal' as any).props.onCancel(),
  );
  expect(navigation.replace.mock.calls).toEqual([['Main']]);
});

it('연결이 안 되면 그 자리에서 다시 시도할 수 있다', async () => {
  visitor.mockRejectedValueOnce(new Error('Network Error'));
  const navigation = await open();
  await wait(1000);
  expect(navigation.replace).not.toHaveBeenCalled();
  const json = () => JSON.stringify(tree!.toJSON());
  expect(json()).toContain('연결하지 못했어요');
  await act(async () => {
    tree!.root
      .findAll(n => n.props.accessibilityLabel === '다시 시도')[0]
      .props.onPress();
  });
  await wait(1000);
  expect(navigation.replace.mock.calls).toEqual([ONBOARDING]);
  expect(json()).not.toContain('연결하지 못했어요');
});
