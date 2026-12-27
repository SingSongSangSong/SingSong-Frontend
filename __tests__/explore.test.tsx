jest.mock('../src/utils/konoSong', () => ({
  offerKonoSong: jest.fn(),
  dropKonoSongOffer: jest.fn(),
}));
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
import ExploreSections from '../src/screens/search/ExploreSections';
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

let lastNav: {navigate: jest.Mock; push: jest.Mock};

const render = async (data: Partial<ExploreResponse>, cached = false) => {
  (getExplore as jest.Mock).mockResolvedValue({...base, ...data});
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  if (cached) {
    client.setQueryData(['explore'], base); // 예전에 연 적이 있다(오래된 캐시)
  }
  const nav = {navigate: jest.fn(), push: jest.fn()};
  lastNav = nav;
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

describe('오늘 부른 곡 칩 = 탭', () => {
  // 부른 순(최근 먼저) 1, 2, 7 — 7은 서버가 줄을 안 줌(앞 6곡만)
  const sung = {
    seedKind: 'sung' as const,
    sungToday: [1, 2, 7].map(id => ({...song(id), isSungToday: true})),
    next: [song(90)],
    sungSimilar: [
      {songId: 1, songs: [song(11), song(12)]},
      {songId: 2, songs: [song(21)]},
    ],
  };
  const tap = (r: TestRenderer.ReactTestRenderer, id: string) =>
    act(() => r.root.findByProps({testID: id}).props.onPress());

  test('기본은 가장 최근에 부른 곡 탭, 그 곡과 비슷한 곡 목록', async () => {
    const t = texts(await render(sung));
    expect(t).toContain('전체');
    expect(t).toContain('노래1와 비슷한 곡');
    expect(t).toContain('노래11');
    expect(t).not.toContain('노래90');
  });

  test('전체 탭은 평균 낸 추천(next)', async () => {
    const r = await render(sung);
    await tap(r, 'sung-tab-all');
    const t = texts(r);
    expect(t).toContain('이어서 부르기 좋은 곡');
    expect(t).toContain('노래90');
    expect(t).not.toContain('노래11');
  });

  test('다른 곡 칩을 누르면 그 곡 목록, 곡 상세로 가지 않는다', async () => {
    const r = await render(sung);
    await tap(r, 'sung-tab-2');
    const t = texts(r);
    expect(t).toContain('노래2와 비슷한 곡');
    expect(t).toContain('노래21');
    expect(lastNav.push).not.toHaveBeenCalled();
  });

  test('줄이 없는 칩은 예전처럼 곡 상세로', async () => {
    const r = await render(sung);
    await tap(r, 'sung-tab-7');
    expect(lastNav.push).toHaveBeenCalledTimes(1);
  });

  test('탭 칩을 길게 누르면 곡 상세로', async () => {
    const r = await render(sung);
    act(() => r.root.findByProps({testID: 'sung-tab-1'}).props.onLongPress());
    expect(lastNav.push).toHaveBeenCalledTimes(1);
  });

  test('다시 불러와 새로 부른 곡이 앞에 와도 보던 탭은 그대로', async () => {
    const client = new QueryClient();
    const view = (data: ExploreResponse) => (
      <QueryClientProvider client={client}>
        <ExploreSections data={data} onPressSong={jest.fn()} />
      </QueryClientProvider>
    );
    const first = {...base, ...sung};
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(view(first));
    });
    // 목록에서 노래3에 불렀어요 → 다시 불러오면 노래3이 맨 앞
    const again = {
      ...first,
      sungToday: [{...song(3), isSungToday: true}, ...first.sungToday],
      sungSimilar: [{songId: 3, songs: [song(31)]}, ...sung.sungSimilar],
    };
    await act(async () => {
      r.update(view(again));
    });
    const t = texts(r);
    expect(t).toContain('노래1와 비슷한 곡');
    expect(t).not.toContain('노래31');
  });

  test('sungSimilar가 없으면(옛 서버) 전체 탭 없이 예전 화면', async () => {
    const {sungSimilar: _drop, ...old} = sung;
    const t = texts(await render(old));
    expect(t).not.toContain('전체');
    expect(t).toContain('이어서 부르기 좋은 곡');
  });
});
