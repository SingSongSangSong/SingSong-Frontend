import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {homeStackNavigations, searchStackNavigations} from '../src/constants';
import {applyLang} from '../src/i18n';

const mockScreens: Record<string, any> = {};
jest.mock('@react-navigation/stack', () => ({
  CardStyleInterpolators: {},
  TransitionPresets: {},
  TransitionSpecs: {},
  createStackNavigator: () => ({
    Navigator: ({children}: any) => children,
    Screen: ({name, options}: any) => {
      mockScreens[name] = options;
      return null;
    },
  }),
}));

// 제목만 본다. 화면 안쪽은 네이티브 모듈까지 딸려 와서 비운다.
jest.mock('../src/components', () => ({}));
const fs = require('fs');
declare const __dirname: string;
const SCREENS = `${__dirname}/../src/screens`;
fs.readdirSync(SCREENS, {recursive: true})
  .filter((f: string) => f.endsWith('.tsx'))
  .forEach((f: string) => jest.doMock(`${SCREENS}/${f}`, () => () => null));

afterEach(() => applyLang('ko'));

const titleOf = (Navigator: React.ComponentType, name: string) => {
  act(() => {
    renderer.create(<Navigator />);
  });
  return mockScreens[name]({
    route: {params: {tag: '밴드송'}},
    navigation: {},
  }).headerTitle;
};

test.each([
  [
    '홈',
    () => require('../src/navigations/stack/HomeStackNavigator').default,
    homeStackNavigations.RCD_DETAIL,
  ],
  [
    '탐색',
    () => require('../src/navigations/stack/SearchStackNavigator').default,
    searchStackNavigations.SEARCH_RCD_DETAIL,
  ],
])('%s의 장르 곡 목록 제목은 고른 언어로 보인다', (_, load, name) => {
  expect(titleOf(load(), name)).toBe('밴드송');
  applyLang('ja');
  expect(titleOf(load(), name)).toBe('バンドの曲');
});
