jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  logRefresh: jest.fn(),
}));
jest.mock('../src/utils/keepActions', () => ({
  addKeep: jest.fn(),
  removeKeep: jest.fn(),
}));
jest.mock('../src/api/song-api', () => ({postRcdRefreshV2: jest.fn()}));
// 실제 목록은 barrel(components)을 통해 네이티브 모듈을 잔뜩 끌고 온다.
jest.mock('../src/components', () => ({
  RefreshSongsList: ({
    songlistData,
    handleRefreshSongs,
  }: {
    songlistData: {songName: string}[];
    handleRefreshSongs: () => void;
  }) => {
    const {Text, TouchableOpacity} = require('react-native');
    return (
      <TouchableOpacity testID="more" onPress={handleRefreshSongs}>
        <Text>{songlistData.map(s => s.songName).join(',')}</Text>
      </TouchableOpacity>
    );
  },
}));
jest.mock('../src/components/message/EmptyState', () => ({
  EmptyState: () => null,
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import RcdHomeScreen from '../src/screens/recommendation/RcdHomeScreen';
import {postRcdRefreshV2} from '../src/api/song-api';

const page = (prefix: string, n = 20) => ({
  data: {
    songs: Array.from({length: n}, (_, i) => ({
      songId: i,
      songName: `${prefix}${i}`,
    })),
    nextPage: 2,
  },
});

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 0));
  });

const render = async () => {
  (postRcdRefreshV2 as jest.Mock).mockImplementation(
    async (_p: number, _t: string, sort: string) =>
      page(sort === 'popular' ? '인기' : '추천'),
  );
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <RcdHomeScreen
        {...({
          navigation: {navigate: jest.fn(), push: jest.fn()},
          route: {name: '_RcdDetail', params: {tag: '밴드송'}},
        } as unknown as React.ComponentProps<typeof RcdHomeScreen>)}
      />,
    );
  });
  await flush();
  return r;
};

beforeEach(() => (postRcdRefreshV2 as jest.Mock).mockReset());

test('처음엔 추천순으로 불러오고 정렬 칩이 보인다', async () => {
  const r = await render();
  expect(postRcdRefreshV2).toHaveBeenCalledWith(1, '밴드송', 'recommend', {});
  const t = texts(r);
  expect(t).toContain('추천순');
  expect(t).toContain('인기순');
  expect(t).toContain('추천0');
});

test('인기순을 누르면 1쪽부터 인기순으로 다시 불러온다', async () => {
  const r = await render();
  await act(async () => {
    r.root.findByProps({testID: 'tag-sort-popular'}).props.onPress();
  });
  await flush();
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(1, '밴드송', 'popular', {});
  expect(texts(r)).toContain('인기0');
  expect(texts(r)).not.toContain('추천0');
});

test('인기순에서 더 불러오기도 인기순', async () => {
  const r = await render();
  await act(async () => {
    r.root.findByProps({testID: 'tag-sort-popular'}).props.onPress();
  });
  await flush();
  await act(async () => {
    r.root.findByProps({testID: 'more'}).props.onPress();
  });
  await flush();
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(2, '밴드송', 'popular', {});
});

const press = async (r: TestRenderer.ReactTestRenderer, testID: string) => {
  await act(async () => {
    r.root.findByProps({testID}).props.onPress();
  });
  await flush();
};

test('MR 빼기를 누르면 1쪽부터 MR 없이 다시 불러오고, 다시 누르면 풀린다', async () => {
  const r = await render();
  await press(r, 'tag-filter-nomr');
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(1, '밴드송', 'recommend', {
    noMr: true,
  });
  await press(r, 'tag-filter-nomr');
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(1, '밴드송', 'recommend', {});
});

test('성별·연대는 하나씩만 고르고, 정렬을 바꾸거나 더 불러와도 필터가 유지된다', async () => {
  const r = await render();
  await press(r, 'tag-filter-gender-male');
  await press(r, 'tag-filter-gender-female');
  await press(r, 'tag-filter-decade-2000');
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(1, '밴드송', 'recommend', {
    gender: 'female',
    decade: 2000,
  });
  await press(r, 'tag-sort-popular');
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(1, '밴드송', 'popular', {
    gender: 'female',
    decade: 2000,
  });
  await press(r, 'more');
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(2, '밴드송', 'popular', {
    gender: 'female',
    decade: 2000,
  });
  await press(r, 'tag-filter-decade-2000');
  expect(postRcdRefreshV2).toHaveBeenLastCalledWith(1, '밴드송', 'popular', {
    gender: 'female',
  });
});
