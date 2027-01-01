jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('../src/hooks/useLogin', () => ({
  __esModule: true,
  default: () => ({
    handleAppleLogin: jest.fn(),
    handleGoogleLogin: jest.fn(),
    handleKakaoLogin: jest.fn(),
    isLoggedProcess: false,
  }),
}));
jest.mock('../src/components', () => {
  const {LargeButton} = jest.requireActual(
    '../src/components/button/LargeButton',
  );
  return {LargeButton};
});
[
  'kakao',
  'logoBlack',
  'singsongsangsong',
  'appleLogo',
  'googleLogo',
  'delete',
].forEach(name =>
  jest.doMock(`../src/assets/svg/${name}.svg`, () => `Svg-${name}`),
);
import React from 'react';
import {Platform} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {applyLang, Lang} from '../src/i18n';
import {useLangStore} from '../src/store/useLangStore';

const LoginScreen = require('../src/screens/auth/LoginScreen').default;

const words = ['Apple', 'Google', '이메일', 'email', 'Kakao', '카카오'];
const navigation = {
  canGoBack: jest.fn(() => true),
  goBack: jest.fn(),
  replace: jest.fn(),
};
let r: TestRenderer.ReactTestRenderer;
const draw = (lang: Lang, os: 'ios' | 'android', where?: string) => {
  Platform.OS = os;
  applyLang(lang);
  useLangStore.setState({lang});
  act(() => {
    r = TestRenderer.create(
      <LoginScreen
        navigation={navigation as any}
        route={{params: where && {where}} as any}
      />,
    );
  });
  const json = JSON.stringify(r!.toJSON());
  return {
    json,
    order: words
      .filter(w => json.includes(w))
      .sort((a, b) => json.indexOf(a) - json.indexOf(b)),
  };
};
const os = Platform.OS;
afterEach(() => {
  Platform.OS = os;
  applyLang('ko');
  useLangStore.setState({lang: 'ko'});
});

test('한국어는 단추도 모두 한국어이고 이메일이 맨 뒤다', () => {
  expect(draw('ko', 'android')).toMatchObject({
    order: ['Google', '카카오', '이메일'],
  });
  const ios = draw('ko', 'ios');
  expect(ios.order).toEqual(['Apple', 'Google', '카카오', '이메일']);
  expect(ios.json).toContain('Svg-singsongsangsong');
});

test('한국어가 아니면 카카오가 맨 뒤이고 한글이 없다', () => {
  const android = draw('en', 'android');
  expect(android.order).toEqual(['Google', 'email', 'Kakao']);
  // 언어 단추만 그 언어 이름으로 적는다
  expect(android.json.replace(/한국어/g, '')).not.toMatch(/[가-힣]/);
  const ios = draw('en', 'ios');
  expect(ios.order).toEqual(['Apple', 'Google', 'email', 'Kakao']);
  expect(ios.json).not.toContain('Svg-singsongsangsong');
  expect(ios.json).toContain('SingSong');
});

test.each([
  ['keep', '로그인하면 담은 곡을 계속 볼 수 있어요'],
  ['sing', '로그인하고 이어서 할 수 있어요'],
])('왜 로그인하는지 한 줄로 적는다: %s', (where, line) => {
  expect(draw('ko', 'android', where).json).toContain(line);
});

const press = (label: string) =>
  act(() =>
    r.root.findAll(n => n.props.accessibilityLabel === label)[0].props.onPress(),
  );

test('닫으면 보던 화면으로, 밑에 화면이 없으면 새로 시작한다', () => {
  draw('ko', 'android', 'keep');
  press('닫기');
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
  navigation.canGoBack.mockReturnValueOnce(false);
  press('닫기');
  expect(navigation.replace).toHaveBeenCalledWith('Splash');
});

test('이메일 로그인은 부른 곳을 들고 간다', () => {
  draw('ko', 'android', 'keep');
  act(() =>
    r.root
      .findAll(n => n.props.title === '이메일로 로그인' && n.props.onPress)[0]
      .props.onPress(),
  );
  expect(navigation.replace).toHaveBeenCalledWith('EmailLogin', {where: 'keep'});
});
