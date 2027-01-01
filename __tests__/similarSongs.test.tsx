jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('../src/api/song-api', () => ({
  getSimilarSongs: jest.fn(),
  getV2Chart: jest.fn(),
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(),
  getKeepListSongs: jest.fn(),
}));
jest.mock('../src/api/search-api', () => ({getSearch: jest.fn()}));
jest.mock('../src/assets/svg/checkCircle.svg', () => 'Svg');
jest.mock('../src/assets/svg/plusCircle.svg', () => 'Svg');
jest.mock('../src/components/module/keep/SearchInputForKeepSong', () => ({
  SearchInputForKeepSong: 'SearchInput',
}));
jest.mock('../src/components/item/ExploreSongRow', () => ({
  ExploreSongRow: 'Row',
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClientProvider} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import queryClient from '../src/api/queryClient';
import {getSimilarSongs, getV2Chart} from '../src/api/song-api';
import {getKeepLists, getKeepListSongs} from '../src/api/keepList-api';
import SimilarSongsScreen from '../src/screens/llm/SimilarSongsScreen';

const song = (id: number) => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  isKeep: false,
  isSungToday: false,
});
const nav = {push: jest.fn(), goBack: jest.fn()};
const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
const open = async (name: string, seeds?: object[]) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={queryClient}>
        <SimilarSongsScreen
          {...({
            navigation: nav,
            route: {name, params: seeds && {seeds}},
          } as any)}
        />
      </QueryClientProvider>,
    );
  });
  await flush();
  return r;
};
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const press = async (r: TestRenderer.ReactTestRenderer, text: string) => {
  let n = r.root.findAll(
    x =>
      x.props.accessibilityLabel === text ||
      ((x.type as string) === 'Text' && x.props.children === text),
  )[0];
  while (!n.props.onPress) {
    n = n.parent!;
  }
  await act(async () => n.props.onPress());
  await flush();
};

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  (getKeepLists as jest.Mock).mockResolvedValue([{keepListId: 1}]);
  (getKeepListSongs as jest.Mock).mockResolvedValue({
    data: {songs: [1, 2, 3, 4].map(song)},
  });
  (getSimilarSongs as jest.Mock).mockResolvedValue([song(7)]);
});

// 캐시 정리 타이머가 남으면 jest가 끝나지 않는다
afterAll(() => queryClient.clear());

test('보관함에서 3곡까지 고르고 같은 화면을 결과로 쌓는다', async () => {
  const r = await open('_SearchSimilarSongs');
  for (const i of [1, 2, 3, 4]) {
    await press(r, `노래${i} 고르기`);
  }
  expect(Toast.show).toHaveBeenCalledTimes(1);
  await press(r, '3곡과 비슷한 노래 보기');
  expect(nav.push).toHaveBeenCalledWith('_SearchSimilarSongs', {
    seeds: [1, 2, 3].map(song),
  });
  expect(getV2Chart).not.toHaveBeenCalled();
});

test('보관함이 비었으면 인기차트에서 고른다', async () => {
  (getKeepListSongs as jest.Mock).mockResolvedValue({data: {songs: []}});
  (getV2Chart as jest.Mock).mockResolvedValue({
    data: {
      charts: [
        {
          chartKey: 'MIXED_ALL',
          songs: [
            {...song(5), singerName: undefined, artistName: '차트가수'},
            {...song(0), artistName: ''},
          ],
        },
      ],
    },
  });
  const r = await open('_SimilarSongs');
  expect(texts(r)).toContain('차트가수');
  expect(texts(r)).not.toContain('노래0');
});

test.each([
  ['_SimilarSongs', '_SongDetail'],
  ['_SearchSimilarSongs', '_SearchSongDetail'],
])('%s: 결과를 보여주고 같은 가수를 빼고 곡을 연다', async (name, detail) => {
  const r = await open(name, [song(1), song(2)]);
  expect(getSimilarSongs).toHaveBeenLastCalledWith([1, 2], false);
  expect(texts(r)).toContain('노래1 · 가수1');
  await press(r, '같은 가수 빼기');
  expect(getSimilarSongs).toHaveBeenLastCalledWith([1, 2], true);
  act(() => r.root.findByType('Row' as any).props.onPressSong(song(7)));
  expect(nav.push).toHaveBeenCalledWith(
    detail,
    expect.objectContaining({songId: 7, singerName: '가수7'}),
  );
  await press(r, '다시 고르기');
  expect(nav.goBack).toHaveBeenCalled();
});

test('실패하면 눌러서 다시 부르고, 없으면 없다고 알린다', async () => {
  (getSimilarSongs as jest.Mock).mockRejectedValueOnce(new Error('x'));
  (getSimilarSongs as jest.Mock).mockResolvedValueOnce([]);
  const r = await open('_SimilarSongs', [song(1)]);
  await press(r, '곡을 불러오지 못했어요. 눌러서 다시 시도해 주세요');
  expect(texts(r)).toContain('비슷한 노래를 찾지 못했어요');
});
