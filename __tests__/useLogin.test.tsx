import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import * as amplitude from '@amplitude/analytics-react-native';
import {login} from '@react-native-kakao/user';
import {appleAuth} from '@invertase/react-native-apple-authentication';
import useLogin from '../src/hooks/useLogin';
import {beginMemberLogin, finishMemberLogin} from '../src/utils/login';
import {showToast} from '../src/utils/toast';

jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('@react-native-kakao/user', () => ({login: jest.fn()}));
jest.mock('@invertase/react-native-apple-authentication', () => ({
  appleAuth: {
    performRequest: jest.fn(),
    Operation: {LOGIN: 1},
    Scope: {EMAIL: 0, FULL_NAME: 1},
  },
}));
const mockGoogleSignIn = jest.fn();
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signOut: jest.fn(async () => null),
    signIn: (...args: any[]) => mockGoogleSignIn(...args),
  },
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/utils/login', () => ({
  beginMemberLogin: jest.fn(),
  finishMemberLogin: jest.fn(),
}));

const begin = beginMemberLogin as jest.Mock;
const finish = finishMemberLogin as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  (login as jest.Mock).mockResolvedValue({idToken: 'kid'});
  begin.mockResolvedValue({terms: false, publicKeep: false});
  finish.mockResolvedValue(undefined);
});

const render = async ({over = true} = {}) => {
  const navigation = {
    replace: jest.fn(),
    goBack: jest.fn(),
    canGoBack: () => over,
    isFocused: jest.fn(() => true),
  } as any;
  let hook: ReturnType<typeof useLogin>;
  const C = () => {
    hook = useLogin({navigation, where: 'keep'});
    return null;
  };
  await act(async () => {
    TestRenderer.create(<C />);
  });
  return {
    navigation,
    run: (name: 'handleKakaoLogin' | 'handleAppleLogin' | 'handleGoogleLogin') =>
      act(async () => {
        await hook![name]();
      }),
    busy: () => hook!.isLoggedProcess,
  };
};

it('로그인하면 창만 닫아 보던 화면으로 돌아간다', async () => {
  const s = await render();
  await s.run('handleKakaoLogin');
  expect(begin).toHaveBeenCalledWith('KAKAO_KEY', 'kid', 'keep');
  expect(finish).toHaveBeenCalledTimes(1);
  expect(s.navigation.goBack).toHaveBeenCalledTimes(1);
  expect(s.navigation.replace).not.toHaveBeenCalled();
  expect(s.busy()).toBe(false);
});

it('로그인이 끊겨 연 창이면 밑에 화면이 없어 홈을 연다', async () => {
  const s = await render({over: false});
  await s.run('handleKakaoLogin');
  expect(s.navigation.replace).toHaveBeenCalledWith('Main');
});

it('새 회원은 약관으로 가고 아직 로그인하지 않는다', async () => {
  begin.mockResolvedValue({terms: true, publicKeep: true});
  mockGoogleSignIn.mockResolvedValue({type: 'success', data: {idToken: 'gid'}});
  const s = await render();
  await s.run('handleGoogleLogin');
  expect(begin).toHaveBeenCalledWith('GOOGLE_KEY', 'gid', 'keep');
  expect(s.navigation.replace).toHaveBeenCalledWith('Terms', {
    publicKeep: true,
  });
  expect(finish).not.toHaveBeenCalled();
});

it('기다리는 사이 창을 닫았으면 로그인하지 않는다', async () => {
  const s = await render();
  begin.mockImplementation(async () => {
    s.navigation.isFocused.mockReturnValue(false);
    return {terms: false, publicKeep: false};
  });
  await s.run('handleKakaoLogin');
  expect(finish).not.toHaveBeenCalled();
  expect(s.navigation.goBack).not.toHaveBeenCalled();
});

it.each([
  ['handleKakaoLogin', () => (login as jest.Mock).mockRejectedValue({code: 'Cancelled'})],
  ['handleKakaoLogin', () => (login as jest.Mock).mockRejectedValue({code: 'AccessDenied'})],
  ['handleAppleLogin', () => (appleAuth.performRequest as jest.Mock).mockRejectedValue({code: '1001'})],
  ['handleGoogleLogin', () => mockGoogleSignIn.mockResolvedValue({type: 'cancelled', data: null})],
] as const)('사용자가 취소하면 조용하다: %s', async (name, cancel) => {
  cancel();
  const s = await render();
  await s.run(name);
  expect(begin).not.toHaveBeenCalled();
  expect(showToast).not.toHaveBeenCalled();
  expect(s.busy()).toBe(false);
  expect((amplitude.track as jest.Mock).mock.calls.map(c => c[0])).toEqual([
    'login_attempt',
  ]);
});

it('진짜 실패는 알리고 기록한다', async () => {
  begin.mockRejectedValue({response: {status: 500}});
  const s = await render();
  await s.run('handleKakaoLogin');
  expect(showToast).toHaveBeenCalledTimes(1);
  expect(amplitude.track).toHaveBeenCalledWith('login_fail', {
    provider: 'KAKAO_KEY',
    code: '500',
  });
  expect(s.navigation.goBack).not.toHaveBeenCalled();
  expect(s.busy()).toBe(false);
});
