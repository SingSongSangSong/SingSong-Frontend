jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('@react-native-firebase/app', () => ({
  getApp: () => ({options: {apiKey: 'key'}}),
}));
jest.mock('../src/assets/svg/arrowLeft.svg', () => 'Svg');
const mockLogin = jest.fn();
jest.mock('../src/hooks/useLogin', () => ({
  __esModule: true,
  default: () => ({handleEmailLogin: mockLogin, isLoggedProcess: false}),
}));

import axios from 'axios';
import React from 'react';
import {TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import EmailLoginScreen from '../src/screens/auth/EmailLoginScreen';
import {applyLang} from '../src/i18n';

const post = jest.spyOn(axios, 'post');
const token = (verified: boolean) =>
  `h.${(globalThis as any).btoa(JSON.stringify({email_verified: verified}))}.s`;
const fail = (message: string) =>
  Object.assign(new Error(message), {
    response: {status: 400, data: {error: {message}}},
  });
let verified: boolean;
let errors: Record<string, Error>;
const calls = () =>
  post.mock.calls.map(([url, body]) => [
    String(url).split('accounts:')[1],
    (body as any).requestType,
  ]);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  verified = false;
  errors = {};
  post.mockImplementation(async url => {
    const name = String(url).split('accounts:')[1];
    if (errors[name]) {
      throw errors[name];
    }
    return {data: {idToken: token(verified)}} as any;
  });
});
let tree: TestRenderer.ReactTestRenderer | undefined;
afterEach(() => {
  act(() => tree?.unmount());
  jest.useRealTimers();
  applyLang('ko');
});

const open = async () => {
  const navigation = {replace: jest.fn()} as any;
  await act(async () => {
    tree = TestRenderer.create(
      <EmailLoginScreen
        navigation={navigation}
        route={{key: 'e', name: 'EmailLogin', params: {where: 'keep'}} as any}
      />,
    );
  });
  const r = tree!;
  const find = (label: string) =>
    r.root.findAll(
      n =>
        typeof n.type !== 'string' &&
        n.props.accessibilityLabel === label &&
        n.props.onPress,
    )[0];
  return {
    navigation,
    find,
    text: () =>
      r.root
        .findAll(n => (n.type as string) === 'Text')
        .map(n => [].concat(n.props.children).join(''))
        .join('|'),
    type: (email: string, password?: string) =>
      act(async () => {
        const inputs = r.root.findAllByType(TextInput);
        inputs[0].props.onChangeText(email);
        if (password !== undefined) {
          inputs[1].props.onChangeText(password);
        }
      }),
    press: (label: string) =>
      act(async () => {
        await find(label).props.onPress();
      }),
  };
};

it('가입 → 인증 메일 → 확인되면 로그인한다', async () => {
  applyLang('ko');
  const s = await open();
  await s.press('이메일로 가입하기');
  await s.type(' me@test.com ', '1234567');
  expect(s.find('가입하기').props.disabled).toBe(true); // 8자부터
  await s.type(' me@test.com ', '12345678');
  await s.press('가입하기');
  expect(calls()).toEqual([
    ['signUp', undefined],
    ['sendOobCode', 'VERIFY_EMAIL'],
  ]);
  expect((post.mock.calls[0][1] as any).email).toBe('me@test.com');
  expect((post.mock.calls[1][2] as any).headers['X-Firebase-Locale']).toBe('ko');
  expect(s.text()).toContain('me@test.com');
  expect(s.text()).toContain('스팸함');

  await s.press('메일에서 인증을 마쳤어요');
  expect(mockLogin).not.toHaveBeenCalled();
  expect(s.text()).toContain('아직 인증되지 않았어요');

  verified = true;
  await s.press('메일에서 인증을 마쳤어요');
  expect(mockLogin).toHaveBeenCalledWith(token(true));
});

it('인증 메일은 60초마다 다시 보낼 수 있다', async () => {
  const s = await open();
  await s.type('me@test.com', '12345678');
  await s.press('로그인');
  expect(s.text()).toContain('인증 메일'); // 인증 안 한 계정은 인증 화면으로
  await s.press('인증 메일 다시 보내기');
  expect(calls().filter(c => c[0] === 'sendOobCode')).toHaveLength(1);
  expect(s.find('인증 메일 다시 보내기').props.disabled).toBe(true);
  for (let i = 0; i < 60; i++) {
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
  }
  expect(s.find('인증 메일 다시 보내기').props.disabled).toBe(false);
});

it('인증한 계정은 바로 로그인한다', async () => {
  verified = true;
  const s = await open();
  await s.type('me@test.com', '12345678');
  await s.press('로그인');
  expect(mockLogin).toHaveBeenCalledWith(token(true));
});

it.each(['INVALID_LOGIN_CREDENTIALS', 'EMAIL_NOT_FOUND', 'INVALID_PASSWORD'])(
  '%s: 가입된 이메일인지 알려 주지 않는다',
  async code => {
    errors.signInWithPassword = fail(code);
    const s = await open();
    await s.type('me@test.com', '12345678');
    await s.press('로그인');
    expect(s.text()).toContain('이메일이나 비밀번호가 맞지 않아요');
  },
);

it('서버가 안 되면 비밀번호 탓을 하지 않는다', async () => {
  errors.signInWithPassword = new Error('Network Error');
  const s = await open();
  await s.type('me@test.com', '12345678');
  await s.press('로그인');
  expect(s.text()).not.toContain('맞지 않아요');
  expect(s.text()).toContain('잠시 후 다시 시도해 주세요');
});

it('없는 이메일로 재설정해도 같은 안내를 한다', async () => {
  errors.sendOobCode = fail('EMAIL_NOT_FOUND');
  const s = await open();
  await s.press('비밀번호를 잊었어요');
  await s.type('me@test.com');
  await s.press('재설정 메일 보내기');
  expect(calls()).toEqual([['sendOobCode', 'PASSWORD_RESET']]);
  expect(s.text()).toContain('가입한 이메일이면 메일이 도착해요');
});
