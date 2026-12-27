jest.mock('../src/components/module/KonoSongSettingRow', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/assets/svg/appleWhiteLogo.svg', () => 'Icon');
jest.mock('../src/assets/svg/googleLogo.svg', () => 'Icon');
jest.mock('../src/assets/svg/arrowRight.svg', () => 'Icon');
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
jest.mock('../src/components', () => ({CustomModal: 'CustomModal'}));
jest.mock('../src/components/module/ReminderSettingRow', () => 'Row');
jest.mock('../src/components/message/LanguageSheet', () => ({
  LanguageSheet: 'LanguageSheet',
}));
jest.mock('../src/components/message/PreferenceSheet', () => ({
  PreferenceSheet: 'PreferenceSheet',
}));
// SettingScreen이 손님인지 읽는다
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(),
}));
jest.mock('../src/hooks/useSetting', () => () => ({}));
jest.mock('../src/hooks/useGuestLogin', () => () => ({}));
jest.mock('../src/hooks/usePreference', () => () => ({
  preference: null,
  save: jest.fn(),
}));
jest.mock('../src/utils', () => ({logTrack: jest.fn(), policyUrl: jest.fn()}));
jest.mock('@react-navigation/native', () => ({CommonActions: {}}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {homeStackNavigations} from '../src/constants';
import {RELEASE_NOTES} from '../src/constants/releaseNotes';
import {applyLang, LANGS} from '../src/i18n';
import ReleaseNotesScreen from '../src/screens/home/ReleaseNotesScreen';
import SettingScreen from '../src/screens/home/SettingScreen';

const fs = require('fs');
const path = require('path');

declare const __dirname: string;
const read = (file: string): string =>
  fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const mount = async (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(el);
  });
  return r;
};

afterEach(() => applyLang('ko'));

test('버전을 올리면 그 버전의 소식도 맨 위에 넣어야 한다', () => {
  const android = read('android/app/build.gradle').match(
    /versionName "([^"]+)"/,
  )![1];
  const ios = [
    ...read('ios/singsongsangsong_frontend.xcodeproj/project.pbxproj').matchAll(
      /MARKETING_VERSION = ([^;]+);/g,
    ),
  ].map(m => m[1]);
  expect(RELEASE_NOTES[0].version).toBe(android);
  expect(new Set(ios)).toEqual(new Set([android]));
});

test('모든 버전에 모든 언어의 글이 있다', () => {
  for (const {version, notes} of RELEASE_NOTES) {
    for (const {code} of LANGS) {
      expect([version, code, notes[code].filter(Boolean).length > 0]).toEqual([
        version,
        code,
        true,
      ]);
    }
  }
});

test.each(['ko', 'th'] as const)('%s로 고른 언어의 글을 보인다', async lang => {
  applyLang(lang);
  const r = await mount(<ReleaseNotesScreen />);
  const json = JSON.stringify(r.toJSON());
  const {version, notes} = RELEASE_NOTES[0];
  expect(json).toContain(version);
  notes[lang].forEach(note => expect(json).toContain(note));
  expect(json.includes(notes.en[0])).toBe(false);
});

test('설정의 앱 버전 줄을 누르면 업데이트 소식으로 간다', async () => {
  const push = jest.fn();
  const r = await mount(
    <SettingScreen {...({navigation: {push}, route: {}} as any)} />,
  );
  act(() => r.root.findByProps({testID: 'release-notes'}).props.onPress());
  expect(push).toHaveBeenCalledWith(homeStackNavigations.RELEASE_NOTES);
});
