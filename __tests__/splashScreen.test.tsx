import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import SplashScreen from '../src/screens/splash/SplashScreen';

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

it.each([
  [false, 'Login'],
  [true, 'Main'],
])('1초 안에 다음 화면으로 간다 (로그인 %s)', async (valid, screen) => {
  mockToken.mockResolvedValue(valid);
  const navigation = await open();
  expect(navigation.replace).not.toHaveBeenCalled(); // 로고는 보여 준다
  await wait(1000);
  expect(navigation.replace.mock.calls).toEqual([[screen]]);
});

it('버전 확인이 늦으면 끝날 때까지 기다린다', async () => {
  mockVersion.mockImplementation(
    () => new Promise(r => setTimeout(() => r(true), 1500)),
  );
  const navigation = await open();
  await wait(1400);
  expect(navigation.replace).not.toHaveBeenCalled();
  await wait(200);
  expect(navigation.replace.mock.calls).toEqual([['Login']]);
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
  act(() => tree!.root.findByType('CustomModal' as any).props.onCancel());
  expect(navigation.replace.mock.calls).toEqual([['Main']]);
});

it('시작 확인이 실패하면 로그인 화면으로 간다', async () => {
  mockToken.mockRejectedValue(new Error('keychain'));
  const navigation = await open();
  await wait(1000);
  expect(navigation.replace.mock.calls).toEqual([['Login']]);
});
