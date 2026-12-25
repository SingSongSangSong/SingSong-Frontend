// 작은 화면·긴 글자·큰 글자에서 버튼이나 글자가 화면 밖으로 잘리지 않게 하는 배치 규칙
// 묶음 index는 jest가 못 읽는 네이티브 모듈까지 끌고 와서, 쓰는 것만 진짜 파일에서 가져온다
jest.mock('../src/components', () => ({
  ...jest.requireActual('../src/components/button/OutlineButton'),
  RadioButton: 'RadioButton',
  ...jest.requireActual('../src/components/list/SearchRecentList'),
  ...jest.requireActual('../src/components/item/SearchRecentItem'),
}));

jest.mock('../src/assets/svg/roundDelete.svg', () => 'Icon');
jest.mock('../src/assets/svg/search.svg', () => 'Icon');
jest.mock('../src/assets/svg/arrowLeft.svg', () => 'Icon');
jest.mock('../src/assets/svg/delete.svg', () => 'Icon');
jest.mock('react-native-vector-icons/Ionicons', () => 'Icon');
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
jest.mock('../src/utils', () => jest.requireActual('../src/utils/date'));
jest.mock('../src/api/comment-api', () => ({postCommentReport: jest.fn()}));
jest.mock('../src/api/post-api', () => ({
  postPostsReport: jest.fn(),
  postPostsCommentsReport: jest.fn(),
}));

import React from 'react';
import {ScrollView, StyleSheet, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {SearchRecent} from '../src/components/module/search/SearchRecent';
import {SearchInput} from '../src/components/module/search/SearchInput';
import {SearchInputForKeepSong} from '../src/components/module/keep/SearchInputForKeepSong';
import {SearchInputForPostSong} from '../src/components/module/post/SearchInputForPostSong';
import useSearchRecentStore from '../src/store/useSearchRecentStore';
import ReportScreen from '../src/screens/song/ReportScreen';
import PostReportScreen from '../src/screens/playground/PostReportScreen';
import CommentReportScreen from '../src/screens/playground/CommentReportScreen';

const mount = async (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(el);
  });
  return r;
};
const textNode = (r: TestRenderer.ReactTestRenderer, text: string) =>
  r.root.find(n => (n.type as string) === 'Text' && n.props.children === text);
const props = {navigation: {}, route: {params: {}}} as any;

it.each([
  ['곡 댓글', ReportScreen],
  ['게시글', PostReportScreen],
  ['게시글 댓글', CommentReportScreen],
])(
  '%s 신고: 화면이 짧거나 키보드가 떠도 버튼까지 스크롤된다',
  async (_, Screen: any) => {
    const r = await mount(<Screen {...props} />);
    const scroll = r.root.findByType(ScrollView);
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(true);
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(
      scroll.findAll(
        n => (n.type as string) === 'Text' && n.props.children === '신고하기',
      ),
    ).toHaveLength(1);
  },
);

it('최근 검색: 긴 검색어는 한 줄로 줄고 목록은 화면 넓이를 넘지 않는다', async () => {
  const long = '아주 긴 검색어 '.repeat(10);
  useSearchRecentStore
    .getState()
    .addSearchRecent({recentText: long, date: '2026-12-26T00:00:00Z'});
  const r = await mount(<SearchRecent onPressRecent={jest.fn()} />);
  const text = textNode(r, long);
  expect(text.props.numberOfLines).toBe(1);
  expect(StyleSheet.flatten(text.props.style).flexShrink).toBe(1);
  // 가운데 정렬이면 목록이 가장 긴 줄만큼 넓어져 모든 줄의 X가 밀린다
  const root = r.toJSON() as TestRenderer.ReactTestRendererJSON;
  expect(StyleSheet.flatten(root.props.style).alignItems).toBeUndefined();
});

it.each([
  ['검색', SearchInput],
  ['보관함 곡 추가', SearchInputForKeepSong],
  ['게시글 곡 추가', SearchInputForPostSong],
])('%s 검색창: 글자를 키우면 칸도 커진다', async (_, Input: any) => {
  const r = await mount(
    <Input
      inputText="아이유"
      setInputText={jest.fn()}
      handleOnPressBack={jest.fn()}
      handleOnSubmit={jest.fn()}
      handleInputFocus={jest.fn()}
    />,
  );
  const style = StyleSheet.flatten(
    r.root.findByType(TextInput).props.style,
  ) as any;
  expect(style.height).toBeUndefined();
  expect(style.minHeight).toBe(40);
});
