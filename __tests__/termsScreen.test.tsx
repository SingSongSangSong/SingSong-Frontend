jest.mock('../src/api/member-api', () => ({
  postMemberLoginExtra: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/utils', () => ({
  logPageView: jest.fn(),
  logTrack: jest.fn(),
}));
jest.mock('@react-native-firebase/messaging', () => ({
  AuthorizationStatus: {AUTHORIZED: 1},
  getMessaging: jest.fn(),
  hasPermission: jest.fn(() => Promise.resolve(0)),
}));
jest.mock('react-native-permissions', () => ({}));
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('../src/store/useThemeStore', () => ({
  useThemeStore: (pick: (s: {mode: string}) => unknown) => pick({mode: 'dark'}),
}));
jest.mock('../src/assets/svg/singsongsangsong.svg', () => 'Svg');
jest.mock('../src/assets/svg/arrowRight.svg', () => 'Svg');
jest.mock('../src/assets/svg/arrowLeft.svg', () => 'Svg');
jest.mock('../src/assets/svg/delete.svg', () => 'Svg');
jest.mock('../src/assets/svg/CheckFilled2.svg', () => 'Svg');

import React from 'react';
import {Linking, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import TermsScreen from '../src/screens/auth/TermsScreen';
import {postMemberLoginExtra} from '../src/api/member-api';
import {applyLang} from '../src/i18n';

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

// 바깥 TouchableWithoutFeedback(키보드 닫기)도 글자를 품고 있어 역할로 거른다.
const byLabel = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll(
    n =>
      typeof n.type !== 'string' &&
      ['button', 'radio'].includes(n.props.accessibilityRole) &&
      n.props.onPress &&
      n.findAll(
        t => (t.type as string) === 'Text' && t.props.children === label,
      ).length > 0,
  )[0];

const press = async (node: TestRenderer.ReactTestInstance) => {
  await act(async () => {
    await node.props.onPress();
  });
};

test('agree → profile step → back keeps state → submit sends the same values', async () => {
  const navigation: any = {replace: jest.fn()};
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <TermsScreen navigation={navigation} route={{name: 'Terms'} as any} />,
    );
  });

  // 첫 보관함이 공개로 만들어지는 걸 건너뛸 수 없는 첫 단계에서 알린다.
  expect(texts(r)).toContain('보관함은 공개로 시작해요');

  // 필수 약관 전에는 다음 버튼이 막혀 있다.
  expect(byLabel(r, '다음').props.disabled).toBe(true);
  const allAgree = r.root.findAll(
    n => n.props.accessibilityRole === 'checkbox' && n.props.onPress,
  )[0];
  await press(allAgree);
  expect(byLabel(r, '다음').props.disabled).toBe(false);

  await press(byLabel(r, '다음'));
  expect(texts(r)).toContain('출생연도와 성별을 알려주세요');

  // 뒤로 가면 약관 단계로, 동의 상태는 그대로.
  await press(
    r.root.find(n => n.props.accessibilityLabel === '약관 동의로 돌아가기'),
  );
  expect(texts(r)).toContain('싱송생송에 오신 걸 환영해요');
  expect(byLabel(r, '다음').props.disabled).toBe(false);

  await press(byLabel(r, '다음'));
  await act(async () => {
    r.root.findByType(TextInput).props.onChangeText('1998');
  });
  await press(byLabel(r, '여성'));
  expect(byLabel(r, '여성').props.accessibilityState).toEqual({selected: true});
  await press(byLabel(r, '시작하기'));

  expect(postMemberLoginExtra).toHaveBeenCalledWith('1998', 'FEMALE');
  expect(navigation.replace).toHaveBeenCalledWith('Onboarding', {
    from: 'signup',
  });
});

// App Store 5.1.1(v): 출생연도·성별은 선택이어야 한다.
test('profile step can be skipped without sending birth year or gender', async () => {
  (postMemberLoginExtra as jest.Mock).mockClear();
  const navigation: any = {replace: jest.fn()};
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <TermsScreen navigation={navigation} route={{name: 'Terms'} as any} />,
    );
  });
  await press(
    r.root.findAll(
      n => n.props.accessibilityRole === 'checkbox' && n.props.onPress,
    )[0],
  );
  await press(byLabel(r, '다음'));
  expect(texts(r)).toContain('선택');

  await press(byLabel(r, '건너뛰기'));

  expect(postMemberLoginExtra).not.toHaveBeenCalled();
  expect(navigation.replace).toHaveBeenCalledWith('Onboarding', {
    from: 'signup',
  });
});

test.each([
  [
    'ko',
    'ac414a53adc349868bb7c3584d1bb8b9',
    '01eeabc64725442fac5c2ad91c6ab4a9',
  ],
  [
    'th',
    '442743b14fbd809097d7c00db5ee7f19',
    '442743b14fbd804caaade2638c534811',
  ],
] as const)('%s 화면의 약관·처리방침 링크', async (lang, terms, privacy) => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  applyLang(lang);
  try {
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <TermsScreen
          navigation={{replace: jest.fn()} as any}
          route={{name: 'Terms'} as any}
        />,
      );
    });
    const links = r.root.findAll(
      n => n.props.accessibilityRole === 'link' && n.props.onPress,
      {deep: false},
    );
    links.forEach(n => n.props.onPress());
    expect(open.mock.calls.map(([url]) => url)).toEqual([
      expect.stringContaining(terms),
      expect.stringContaining(privacy),
    ]);
  } finally {
    applyLang('ko');
    open.mockRestore();
  }
});
