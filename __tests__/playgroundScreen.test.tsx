import React from 'react';
jest.mock('../src/hooks/usePlayground', () => ({
  __esModule: true,
  default: () => mockBoard.current,
}));
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('../src/api/game-api', () => ({
  getQuizToday: jest.fn(),
  getWorldcupThemes: jest.fn(),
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

const mockBoard: {current: object} = {current: {}};
const mockTabNavigate = jest.fn();

import {RefreshControl} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import PlaygroundScreen from '../src/screens/playground/PlaygroundScreen';
import {getQuizToday, getWorldcupThemes} from '../src/api/game-api';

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
      push: jest.fn(),
      setOptions: jest.fn(),
      getParent: () => ({navigate: mockTabNavigate}),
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

beforeEach(() => {
  (getQuizToday as jest.Mock).mockResolvedValue({
    date: '2026-12-15',
    opened: 0,
    answered: 0,
    correct: 0,
    finished: false,
    streak: 0,
    rank: 0,
  });
  (getWorldcupThemes as jest.Mock).mockResolvedValue([]);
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

it('orders the hub sections and shows 3 posts with 전체 보기', async () => {
  (getWorldcupThemes as jest.Mock).mockResolvedValue([{name: '발라드 월드컵'}]);
  mockBoard.current = board({posts: [1, 2, 3, 4].map(post)});
  const r = await render();
  const t = texts(r);
  const at = (s: string) => t.indexOf(s);
  expect(at('이번 주 최애 발라드 월드컵')).toBeGreaterThan(-1);
  expect(at('내 기록')).toBeGreaterThan(at('이번 주 최애 발라드 월드컵'));
  expect(at('랜덤 노래')).toBeGreaterThan(at('내 기록'));
  expect(at('오늘 해볼 것')).toBeGreaterThan(at('랜덤 노래'));
  expect(at('커뮤니티')).toBeGreaterThan(at('오늘 해볼 것'));
  expect(at('전체 보기')).toBeGreaterThan(at('커뮤니티'));
  expect(t).toContain('글3');
  expect(t).not.toContain('글4');
  act(() => r.unmount());
});

it('falls back to the quiz banner when there is no worldcup theme', async () => {
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).toContain('오늘의 퀴즈');
  expect(texts(r)).not.toContain('이번 주 최애');
  act(() => r.unmount());
});

it('hides the game sections on 404', async () => {
  (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 404}});
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).not.toContain('오늘 해볼 것');
  expect(texts(r)).toContain('커뮤니티');
  act(() => r.unmount());
});

it('shows 잠시 후 다시 on 503', async () => {
  (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 503}});
  mockBoard.current = board({posts: []});
  const r = await render();
  expect(texts(r)).toContain('잠시 후 다시');
  act(() => r.unmount());
});

it('opens the 코노지도 tab from 코노 지도', async () => {
  mockBoard.current = board({posts: []});
  const r = await render();
  const btn = r.root.findAll(
    n => n.props.accessibilityLabel === '코노 지도 열기',
  )[0];
  act(() => btn.props.onPress());
  expect(mockTabNavigate).toHaveBeenCalledWith('코노지도');
  expect(texts(r)).not.toContain('근처 코인노래방');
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
