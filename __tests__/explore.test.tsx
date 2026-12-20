jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
// 실제 목록은 barrel(components)을 통해 네이티브 모듈을 잔뜩 끌고 온다.
jest.mock('../src/components/list/TagExploreList', () => ({
  ExploreTagList: () => {
    const {Text} = require('react-native');
    return <Text>장르 탐색</Text>;
  },
}));
jest.mock('../src/assets/svg/search.svg', () => 'SearchIcon');
jest.mock('../src/assets/svg/whiteLogo.svg', () => 'Logo');
jest.mock('../src/utils/keepActions', () => ({
  addKeep: jest.fn(),
  removeKeep: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  logPageView: jest.fn(),
  logButtonClick: jest.fn(),
  showToast: jest.fn(),
}));
jest.mock('../src/hooks/useUnknown', () => ({
  __esModule: true,
  default: () => ({unknown: false, toggle: jest.fn()}),
}));
jest.mock('../src/api/explore-api', () => ({
  getExplore: jest.fn(),
  postSing: jest.fn(),
  deleteSing: jest.fn(),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import SearchScreen from '../src/screens/search/SearchScreen';
import {getExplore} from '../src/api/explore-api';
import type {ExploreResponse, ExploreSong} from '../src/types';

const song = (id: number): ExploreSong => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  isSungToday: false,
  isKeep: false,
});
const base: ExploreResponse = {
  sungToday: [],
  seedKind: 'popular',
  next: [song(1)],
  keepLists: [],
};

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const render = async (data: Partial<ExploreResponse>, cached = false) => {
  (getExplore as jest.Mock).mockResolvedValue({...base, ...data});
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  if (cached) {
    client.setQueryData(['explore'], base); // 예전에 연 적이 있다(오래된 캐시)
  }
  const nav = {navigate: jest.fn(), push: jest.fn()};
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <SearchScreen
          {...({
            navigation: nav,
            route: {name: 'Search'},
          } as unknown as React.ComponentProps<typeof SearchScreen>)}
        />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 50));
  });
  return r!;
};

test('오늘 부른 곡이 없으면 안내 문구', async () => {
  expect(texts(await render({sungToday: []}))).toContain(
    "노래방에서 부른 곡에 '불렀어요'를 누르면 다음 곡을 더 잘 골라 드려요",
  );
});

test('seedKind별 머리글', async () => {
  expect(texts(await render({seedKind: 'sung'}))).toContain(
    '이어서 부르기 좋은 곡',
  );
});

test('보관함 줄과 장르 탐색', async () => {
  const t = texts(
    await render({
      keepLists: [{keepListId: 1, name: '회식', songs: [song(2)]}],
    }),
  );
  expect(t).toContain('회식과 비슷한 곡');
  expect(t).toContain('장르 탐색');
});

test('받침 있으면 과', async () => {
  const t = texts(
    await render({
      keepLists: [{keepListId: 1, name: '발라드', songs: [song(2)]}],
    }),
  );
  expect(t).toContain('발라드와 비슷한 곡');
});

test('화면을 열 때 한 번만 불러온다', async () => {
  const {useFocusEffect} = require('@react-navigation/native');
  // 실제처럼 마운트 직후 한 번 포커스된다
  (useFocusEffect as jest.Mock).mockImplementation(cb =>
    React.useEffect(cb, [cb]),
  );
  (getExplore as jest.Mock).mockClear();
  try {
    await render({}, true);
    expect(getExplore).toHaveBeenCalledTimes(1);
  } finally {
    (useFocusEffect as jest.Mock).mockImplementation(() => {});
  }
});

test('불러오는 동안 추천 자리에 로딩 표시, 다 불러오면 사라진다', async () => {
  const {ActivityIndicator} = require('react-native');
  let resolve!: (v: ExploreResponse) => void;
  (getExplore as jest.Mock).mockReturnValueOnce(
    new Promise<ExploreResponse>(res => (resolve = res)),
  );
  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <SearchScreen
          {...({
            navigation: {navigate: jest.fn(), push: jest.fn()},
            route: {name: 'Search'},
          } as unknown as React.ComponentProps<typeof SearchScreen>)}
        />
      </QueryClientProvider>,
    );
  });
  expect(r.root.findAllByType(ActivityIndicator)).toHaveLength(1);
  expect(texts(r)).toContain('장르 탐색');
  await act(async () => {
    resolve(base);
    await new Promise<void>(res => setTimeout(res, 50));
  });
  expect(r.root.findAllByType(ActivityIndicator)).toHaveLength(0);
  expect(texts(r)).toContain('요즘 많이 부르는 곡');
  act(() => r.unmount());
});
