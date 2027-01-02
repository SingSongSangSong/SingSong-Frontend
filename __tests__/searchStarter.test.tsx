// 화면 조각들이 묶음 index를 서로 불러서, 쓸 때 가져온다
jest.mock('../src/components', () => ({
  get SearchRecentList() {
    return jest.requireActual('../src/components/list/SearchRecentList')
      .SearchRecentList;
  },
  get SearchRecentItem() {
    return jest.requireActual('../src/components/item/SearchRecentItem')
      .SearchRecentItem;
  },
  get SearchRecent() {
    return jest.requireActual('../src/components/module/search/SearchRecent')
      .SearchRecent;
  },
  SearchInput: 'SearchInput',
  SearchResult: 'SearchResult',
}));
jest.mock('../src/assets/svg/delete.svg', () => 'Icon');
jest.mock('../src/assets/svg/singsong.svg', () => 'Icon');
jest.mock('../src/assets/svg/sangsong.svg', () => 'Icon');
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));
jest.mock('../src/utils', () => ({
  ...jest.requireActual('../src/utils/date'),
  logButtonClick: jest.fn(),
  logTrack: jest.fn(),
}));
jest.mock('../src/utils/keepActions', () => ({}));
jest.mock('../src/api/search-api', () => ({getSearch: jest.fn()}));
jest.mock('../src/api/song-api', () => ({getStarterSongs: jest.fn()}));

import React from 'react';
import {FlatList, ScrollView} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import TestRenderer, {act} from 'react-test-renderer';
import {getSearch} from '../src/api/search-api';
import {getStarterSongs} from '../src/api/song-api';
import {SongRow} from '../src/components/item/SongRow';
import {applyLang, Lang, t} from '../src/i18n';
import SearchFocusScreen from '../src/screens/search/SearchFocusScreen';
import {useLangStore} from '../src/store/useLangStore';
import useSearchRecentStore from '../src/store/useSearchRecentStore';

const track = amplitude.track as jest.Mock;
const push = jest.fn();
const starter = Array.from({length: 25}, (_, i) => ({
  songId: i + 1,
  songNumber: 1001 + i,
  songName: `Song ${i + 1}`,
  singerName: 'IU',
  album: '',
  isMr: false,
  kind: 'kpop',
}));
const EMPTY = {songName: [], artistName: [], songNumber: []};
const NO_RECENT = 'No recent searches';
const HINT =
  'Try other letters. You can also type the artist in English or in the original script';

let r: TestRenderer.ReactTestRenderer;
let client: QueryClient;
const settle = () =>
  act(async () => {
    await new Promise<void>(done => setTimeout(done, 60));
  });
const mount = async (lang: Lang) => {
  applyLang(lang);
  useLangStore.setState({lang});
  client = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  const props = {
    navigation: {push, goBack: jest.fn()},
    route: {params: {keyword: ''}},
  };
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <SearchFocusScreen {...(props as any)} />
      </QueryClientProvider>,
    );
  });
  await settle();
};
const search = async (keyword: string, found: object) => {
  (getSearch as jest.Mock).mockResolvedValue({data: found});
  const input = () => r.root.findByType('SearchInput' as any).props;
  await act(async () => input().setInputText(keyword));
  await act(async () => input().handleOnSubmit());
  await settle();
};
const texts = () =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''));
const recents = (n: number) => {
  for (let i = 0; i < n; i++) {
    useSearchRecentStore
      .getState()
      .addSearchRecent({recentText: `word ${i}`, date: '2026-12-27T00:00:00Z'});
  }
};

beforeEach(() => {
  jest.clearAllMocks();
  useSearchRecentStore.setState({orderedSearchRecents: []});
  (getStarterSongs as jest.Mock).mockResolvedValue(starter);
});
afterEach(() => {
  act(() => r.unmount());
  client.clear();
  applyLang('ko');
  useLangStore.setState({lang: 'ko'});
});

it('글자를 안 쳤고 최근 검색이 없으면 대표곡 20곡을 보이고, 누르면 곡 화면을 연다', async () => {
  await mount('en');
  expect(texts()).not.toContain(NO_RECENT);
  expect(texts()).toContain('Songs you may know');
  const rows = r.root.findAllByType(SongRow);
  expect(rows).toHaveLength(20);
  expect(rows[0].props.numberFrom).toBe('starter');
  act(() => rows[1].props.onPress());
  expect(push).toHaveBeenCalledWith('_SearchSongDetail', {
    songId: 2,
    songNumber: 1002,
    songName: 'Song 2',
    singerName: 'IU',
    album: '',
    melonLink: '',
    isMr: false,
    isLive: false,
    lyricsVideoId: '',
  });
  expect(track.mock.calls).toEqual([
    ['starter_song_click', {from: 'search', kind: 'kpop'}],
  ]);
});

it('최근 검색이 있으면 그 아래에 이어서 한 번에 내려간다', async () => {
  recents(20);
  await mount('en');
  const list = r.root.findByType(FlatList);
  expect(list.props.data.length).toBeGreaterThan(1);
  expect(list.findAllByType(SongRow)).toHaveLength(20);
  expect(list.props.keyboardShouldPersistTaps).toBe('handled'); // 자판이 떠 있어도 한 번에 눌린다
});

it('대표곡을 못 받으면 최근 검색이 없다고 보인다', async () => {
  (getStarterSongs as jest.Mock).mockRejectedValue(new Error('404'));
  await mount('en');
  expect(texts()).toContain(NO_RECENT);
  expect(texts()).not.toContain('Songs you may know');
});

it('0곡이면 다르게 찾는 법과 대표곡을 보이고, 검색어 없이 센다', async () => {
  await mount('en');
  await search('zzzz', EMPTY);
  expect(texts()).toContain('No results.');
  expect(texts()).toContain(HINT);
  expect(r.root.findByType(ScrollView).findAllByType(SongRow)).toHaveLength(20);
  act(() => r.root.findAllByType(SongRow)[0].props.onPress());
  expect(track.mock.calls).toEqual([
    ['search_empty'],
    ['starter_song_click', {from: 'empty', kind: 'kpop'}],
  ]);
});

it('찾은 곡이 있으면 결과만 보이고 세지 않는다', async () => {
  await mount('en');
  await search('iu', {...EMPTY, songName: [starter[0]]});
  expect(r.root.findAllByType('SearchResult' as any)).toHaveLength(1);
  expect(r.root.findAllByType(SongRow)).toHaveLength(0);
  expect(track).not.toHaveBeenCalled();
});

it('한국어는 두 화면 모두 지금 그대로다', async () => {
  await mount('ko');
  expect(texts()).toEqual(['최근 검색이 없습니다']);
  await search('zzzz', EMPTY);
  expect(texts()).toEqual(['검색 결과가 없습니다.']);
  expect(getStarterSongs).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalled();
});

it.each([
  ['zh', '无'],
  ['zh-TW', '無'],
] as [Lang, string][])('%s의 없음은 %s', async (lang, none) => {
  await mount(lang);
  expect(t('없음')).toBe(none);
});

it('비슷한 이름으로 찾은 결과면 그렇다고 알리고, 그대로 찾은 결과면 알리지 않는다', async () => {
  const NOTE =
    '똑같은 이름이 없어 비슷한 이름으로 찾았어요. 혹시 이 노래인가요?';
  await mount('ko');
  await search('둰은비', {...EMPTY, artistName: starter, near: true});
  expect(r.root.findAllByType('SearchResult' as any)).toHaveLength(1);
  expect(texts()).toContain(NOTE);
  expect(track).toHaveBeenCalledWith('search_near');

  track.mockClear();
  await search('권은비', {...EMPTY, artistName: starter});
  expect(r.root.findAllByType('SearchResult' as any)).toHaveLength(1);
  expect(texts()).not.toContain(NOTE);
  expect(track).not.toHaveBeenCalledWith('search_near');
});
