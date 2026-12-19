import React from 'react';
jest.mock('../src/hooks/usePlayground', () => ({
  __esModule: true,
  default: () => mockBoard.current,
}));
const mockGuest: {current: {isGuest: boolean | null; goLogin: jest.Mock}} = {
  current: {isGuest: false, goLogin: jest.fn()},
};
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => mockGuest.current,
}));
jest.mock('../src/api/game-api', () => ({
  getQuizToday: jest.fn(),
  getWeeklyPlaylists: jest.fn(),
}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('react-native-popover-view', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/utils', () => ({logPageView: jest.fn()}));
jest.mock('../src/components', () => {
  const {Text} = require('react-native');
  return {
    PostList: () => null,
    PostItem: ({title}: {title: string}) => <Text>{title}</Text>,
  };
});
jest.mock('../src/components/message/EmptyState', () => ({
  EmptyState: () => null,
}));
jest.mock('../src/assets/svg/sangsong2.svg', () => 'Svg');
jest.mock('../src/assets/svg/pencil.svg', () => 'Svg');
jest.mock('../src/assets/svg/refresh.svg', () => 'Svg');
jest.mock('../src/assets/svg/moreVertical.svg', () => 'Svg');

// first render loads the whole module graph; cold runs exceed the 5s default
jest.setTimeout(30000);

const mockBoard: {current: object} = {current: {}};
const mockPush = jest.fn();

import {Image, RefreshControl} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import PlaygroundScreen from '../src/screens/playground/PlaygroundScreen';
import {getQuizToday, getWeeklyPlaylists} from '../src/api/game-api';

const board = (over: object) => ({
  isFetching: false,
  isFetchingPosts: false,
  postsError: null,
  posts: undefined,
  isLengthZero: false,
  focusOnRefresh: jest.fn(),
  onRefresh: jest.fn(),
  refetchPosts: jest.fn().mockResolvedValue(undefined),
  handleOnPressWritePost: jest.fn(),
  ...over,
});

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const render = async () => {
  const props: any = {
    navigation: {
      push: mockPush,
      setOptions: jest.fn(),
    },
    route: {name: '_Playground'},
  };
  const qc = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <PlaygroundScreen {...props} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 0));
  });
  return r;
};

const quiz = (over: object = {}) => ({
  date: '2026-12-15',
  opened: 0,
  answered: 0,
  correct: 0,
  finished: false,
  streak: 0,
  rank: 0,
  ...over,
});
const rainy = {
  playlistId: 7,
  title: '비 오는 날',
  description: '',
  publishOn: '2026-12-21',
  songCount: 12,
  covers: ['https://x/1.jpg', 'https://x/2.jpg'],
};
const press = (r: TestRenderer.ReactTestRenderer, label: string) => {
  const n = r.root.findAll(
    x => x.props.accessibilityLabel === label && x.props.onPress,
  )[0];
  act(() => n.props.onPress());
};

beforeEach(() => {
  mockPush.mockClear();
  mockGuest.current = {isGuest: false, goLogin: jest.fn()};
  (getQuizToday as jest.Mock).mockResolvedValue({
    date: '2026-12-15',
    opened: 0,
    answered: 0,
    correct: 0,
    finished: false,
    streak: 0,
    rank: 0,
  });
  (getWeeklyPlaylists as jest.Mock).mockResolvedValue([rainy]);
});

const post = (n: number) => ({
  postId: n,
  title: `글${n}`,
  content: '',
  createdAt: '2026-12-18T00:00:00',
  nickname: 'n',
  likes: 0,
  commentCount: 0,
  memberId: 1,
});

it('orders playlists, games, brag row, community', async () => {
  (getQuizToday as jest.Mock).mockResolvedValue(quiz({streak: 3}));
  mockBoard.current = board({posts: [1, 2, 3, 4].map(post)});
  const r = await render();
  const t = texts(r);
  const at = (s: string) => t.indexOf(s);
  const order = [
    '이번 주 플리',
    '비 오는 날',
    '12곡',
    '노래방에서 놀기',
    '노래 뽑기',
    '최애 월드컵',
    '노래 퀴즈',
    '자랑하기',
    '출석 3일째',
    '커뮤니티',
  ];
  order.forEach((s, i) => {
    expect(at(s)).toBeGreaterThan(i ? at(order[i - 1]) : -1);
  });
  expect(r.root.findAllByType(Image)).toHaveLength(2);
  expect(t).toContain('글3');
  expect(t).not.toContain('글4');
  for (const gone of ['레버 돌리기', '로그인하고 도장 받기', '코노 지도'])
    expect(t).not.toContain(gone);
  act(() => r.unmount());
});

it('opens a playlist from its card', async () => {
  mockBoard.current = board({posts: []});
  const r = await render();
  press(r, '비 오는 날 플리 보기');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundPlaylist', {
    playlistId: 7,
  });
  act(() => r.unmount());
});

it.each([
  ['an error', () => Promise.reject({response: {status: 500}})],
  ['no playlists', () => Promise.resolve([])],
  ['only empty playlists', () => Promise.resolve([{...rainy, songCount: 0}])],
])('hides the playlist section on %s', async (_, res) => {
  (getWeeklyPlaylists as jest.Mock).mockImplementation(res);
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).not.toContain('이번 주 플리');
  expect(texts(r)).toContain('노래방에서 놀기');
  act(() => r.unmount());
});

it('opens song pick and the worldcup theme list from their tiles', async () => {
  mockBoard.current = board({posts: []});
  const r = await render();
  press(r, '노래 뽑기');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundSongPick', undefined);
  press(r, '최애 월드컵');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundWorldcupThemes', undefined);
  act(() => r.unmount());
});

it('quiz tile shows progress', async () => {
  (getQuizToday as jest.Mock).mockResolvedValue(quiz({correct: 2}));
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).toContain('오늘 2/5');
  press(r, '노래 퀴즈');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundQuiz', undefined);
  act(() => r.unmount());
});

it('quiz tile shows 순위 보기 when finished', async () => {
  (getQuizToday as jest.Mock).mockResolvedValue(quiz({finished: true}));
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).toContain('순위 보기');
  press(r, '노래 퀴즈');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundQuizResult', undefined);
  act(() => r.unmount());
});

it('quiz tile shows 잠시 후 다시 on 503 and does not navigate', async () => {
  (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 503}});
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).toContain('잠시 후 다시');
  const tile = r.root.findAll(x => x.props.accessibilityLabel === '노래 퀴즈');
  expect(tile.length).toBeGreaterThan(0);
  expect(tile.every(x => !x.props.onPress)).toBe(true);
  act(() => r.unmount());
});

it('hides games and brag row on an old server (quiz 404)', async () => {
  (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 404}});
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).not.toContain('노래방에서 놀기');
  expect(texts(r)).not.toContain('자랑하기');
  expect(texts(r)).toContain('커뮤니티');
  act(() => r.unmount());
});

it('brag row opens my card for members', async () => {
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).not.toContain('출석');
  press(r, '내 노래방 카드 공유하기');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundMyCard', undefined);
  act(() => r.unmount());
});

it('brag row sends guests to login', async () => {
  const goLogin = jest.fn();
  mockGuest.current = {isGuest: true, goLogin};
  mockBoard.current = board({posts: []});
  const r = await render();
  press(r, '로그인하고 내 카드 만들기');
  expect(goLogin).toHaveBeenCalled();
  act(() => r.unmount());
});

it('shows an empty line under 커뮤니티 with zero posts', async () => {
  mockBoard.current = board({posts: [], isLengthZero: true});
  const r = await render();
  expect(texts(r)).toContain('아직 글이 없어요');
  expect(texts(r)).toContain('전체 보기');
  act(() => r.unmount());
});

it('shows an error line under 커뮤니티 on postsError', async () => {
  mockBoard.current = board({postsError: new Error('x')});
  const r = await render();
  expect(texts(r)).toContain('불러오지 못했어요');
  expect(texts(r)).toContain('전체 보기');
  act(() => r.unmount());
});

it('pull to refresh refetches posts', async () => {
  const refetchPosts = jest.fn().mockResolvedValue(undefined);
  mockBoard.current = board({posts: [], refetchPosts});
  const r = await render();
  refetchPosts.mockClear();
  await act(async () => {
    await r.root.findByType(RefreshControl).props.onRefresh();
  });
  expect(refetchPosts).toHaveBeenCalledTimes(1);
  act(() => r.unmount());
});

it('names the tab 놀이터', () => {
  expect(
    require('../src/constants/navigations').mainTabNavigations.PLAYGROUND,
  ).toBe('놀이터');
});
