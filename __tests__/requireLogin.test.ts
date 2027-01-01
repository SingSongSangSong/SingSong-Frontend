import AsyncStorage from '@react-native-async-storage/async-storage';
import * as amplitude from '@amplitude/analytics-react-native';
import {navigationRef} from '../src/navigations/rootNavigation';
import GuestStore from '../src/store/GuestStore';
import {requireLogin} from '../src/utils/requireLogin';

jest.unmock('../src/utils/requireLogin');
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    setItem: async (k: string, v: string) => void store.set(k, v),
    getItem: async (k: string) => store.get(k) ?? null,
    removeItem: async (k: string) => void store.delete(k),
  };
});
// 화면 더미와 상태 알림만 흉내 낸다
const mockNav = {
  routes: ['Main'] as string[],
  listeners: new Set<() => void>(),
  show(routes: string[]) {
    this.routes = routes;
    [...this.listeners].forEach(f => f());
  },
};
jest.mock('../src/navigations/rootNavigation', () => ({
  navigationRef: {
    isReady: () => true,
    getRootState: () => ({routes: mockNav.routes.map(name => ({name}))}),
    addListener: (_: string, f: () => void) => {
      mockNav.listeners.add(f);
      return () => mockNav.listeners.delete(f);
    },
    navigate: jest.fn((name: string) =>
      mockNav.show([...mockNav.routes, name]),
    ),
  },
}));

const tick = () => new Promise<void>(r => setImmediate(() => r()));
const {setGuestState} = GuestStore();
beforeEach(async () => {
  jest.clearAllMocks();
  mockNav.routes = ['Main'];
  await setGuestState(true);
});

it('회원이면 창 없이 바로 통과한다', async () => {
  await setGuestState(false);
  await expect(requireLogin('keep')).resolves.toBe(true);
  expect(navigationRef.navigate).not.toHaveBeenCalled();
});

it('회원이 두 곡을 잇달아 눌러도 둘 다 통과한다', async () => {
  await setGuestState(false);
  await expect(
    Promise.all([requireLogin('keep'), requireLogin('keep')]),
  ).resolves.toEqual([true, true]);
});

it('약관까지 마치고 닫히면 true', async () => {
  const done = jest.fn();
  requireLogin('keep').then(done);
  await tick();
  expect(navigationRef.navigate).toHaveBeenCalledWith('Login', {where: 'keep'});
  mockNav.show(['Main', 'Terms']);
  await tick();
  expect(done).not.toHaveBeenCalled(); // 약관은 아직 로그인 창 안이다
  await setGuestState(false);
  mockNav.show(['Main']);
  await tick();
  expect(done).toHaveBeenCalledWith(true);
  expect(amplitude.track).toHaveBeenCalledTimes(1);
});

it('그냥 닫으면 false이고 다음에 다시 열 수 있다', async () => {
  const first = requireLogin('sing');
  await tick();
  mockNav.show(['Main']);
  await expect(first).resolves.toBe(false);
  expect((amplitude.track as jest.Mock).mock.calls).toEqual([
    ['login_prompt_shown', {where: 'sing'}],
    ['login_prompt_closed', {where: 'sing'}],
  ]);
  requireLogin('sing');
  await tick();
  expect(navigationRef.navigate).toHaveBeenCalledTimes(2);
  mockNav.show(['Main']);
  await tick();
});

it('두 번 빠르게 눌러도 창은 하나고 두 번째는 아무것도 안 한다', async () => {
  const first = requireLogin('keep');
  await expect(requireLogin('keep')).resolves.toBe(false);
  await tick();
  expect(navigationRef.navigate).toHaveBeenCalledTimes(1);
  await setGuestState(false);
  mockNav.show(['Main']);
  await expect(first).resolves.toBe(true);
});
