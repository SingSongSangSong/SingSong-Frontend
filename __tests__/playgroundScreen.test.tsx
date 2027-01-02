import React from 'react';
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: async () => undefined,
    getItem: async () => null,
    removeItem: async () => undefined,
  },
}));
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
  getWeeklyPlaylist: jest.fn(),
}));
jest.mock('../src/api/post-api', () => ({getHotPosts: jest.fn()}));
jest.mock('../src/api/room-api', () => ({getMyRoom: jest.fn()}));
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('react-native-popover-view', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/utils', () => ({logPageView: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/components', () => {
  const {Text} = require('react-native');
  return {
    PostList: () => null,
    PostItem: ({
      title,
      onPressPost,
    }: {
      title: string;
      onPressPost: () => void;
    }) => <Text onPress={onPressPost}>{title}</Text>,
  };
});
jest.mock('../src/components/message/EmptyState', () => ({
  EmptyState: () => null,
}));
jest.mock('../src/assets/svg/sangsong2.svg', () => 'Svg');
jest.mock('../src/assets/svg/singsong.svg', () => 'Svg');
jest.mock('../src/assets/svg/sangsong.svg', () => 'Svg');
jest.mock('../src/components/module/MbtiFigure', () => ({
  MbtiFigure: 'MbtiFigure',
}));
jest.mock('../src/utils/amplitude', () => ({logTrack: jest.fn()}));
jest.mock('../src/assets/svg/pencil.svg', () => 'Svg');
jest.mock('../src/assets/svg/refresh.svg', () => 'Svg');
jest.mock('../src/assets/svg/moreVertical.svg', () => 'Svg');

// first render loads the whole module graph; cold runs exceed the 5s default
jest.setTimeout(30000);

const mockBoard: {current: object} = {current: {}};
const mockPush = jest.fn();

import {Image, RefreshControl, Share} from 'react-native';
import {applyLang} from '../src/i18n';
import usePartyStore from '../src/store/usePartyStore';
import useMbtiStore from '../src/store/useMbtiStore';
import {logTrack} from '../src/utils/amplitude';
import {getHotPosts} from '../src/api/post-api';
import {getMyRoom} from '../src/api/room-api';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import PlaygroundScreen from '../src/screens/playground/PlaygroundScreen';
import {
  getQuizToday,
  getWeeklyPlaylist,
  getWeeklyPlaylists,
} from '../src/api/game-api';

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
  const qc = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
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
  (logTrack as jest.Mock).mockClear();
  useMbtiStore.setState({code: null});
  (getMyRoom as jest.Mock).mockResolvedValue(null);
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
  (getHotPosts as jest.Mock).mockResolvedValue(hot([]));
  usePartyStore.setState({members: []});
});
const hot = (posts: object[]) => ({data: {posts, lastCursor: 0}});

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

const GAMES = [
  '누가 먼저',
  '노래 뽑기',
  '벌칙 룰렛',
  '사다리',
  '다음 곡 주제',
  '듀엣 짝꿍',
  '최애 월드컵',
  '노래 퀴즈',
];

it('orders solo, party and community sections', async () => {
  (getHotPosts as jest.Mock).mockResolvedValue(hot([1, 2, 3, 4].map(post)));
  mockBoard.current = board({});
  const r = await render();
  const t = texts(r);
  const at = (s: string) => t.indexOf(s);
  const order = [
    '혼자 놀기',
    '노래방 MBTI',
    '1분 · 12문제',
    '이번 주 플리',
    '비 오는 날',
    '12곡',
    '최애 월드컵',
    '노래 퀴즈',
    '친구랑 노래방에서',
    '코노 방',
    '코드로 들어가기',
    ...GAMES.slice(0, 6),
    '오늘 멤버',
    '커뮤니티',
    '전체 보기',
    '글1',
  ];
  order.forEach((s, i) => {
    expect(at(s)).toBeGreaterThan(i ? at(order[i - 1]) : -1);
  });
  expect(getHotPosts).toHaveBeenCalledWith(3);
  const covers = r.root.findAllByType(Image).filter(i => i.props.source?.uri);
  expect(covers).toHaveLength(2);
  expect(t).toContain('글3');
  expect(t).not.toContain('글4');
  for (const gone of ['자랑하기', '내 노래방 카드', '핫게시글'])
    expect(t).not.toContain(gone);
  act(() => r.unmount());
});

it('opens a playlist from its banner and shares it from the icon', async () => {
  (getWeeklyPlaylist as jest.Mock).mockResolvedValue({
    ...rainy,
    songs: [{songId: 1, title: '곡', artist: '가수', album: '', songNumber: 9}],
  });
  const share = jest.spyOn(Share, 'share').mockResolvedValue({} as any);
  mockBoard.current = board({});
  const r = await render();
  press(r, '비 오는 날 플리 보기');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundPlaylist', {
    playlistId: 7,
  });
  await act(async () => {
    await r.root
      .findAll(
        x =>
          x.props.accessibilityLabel === '비 오는 날 공유' && x.props.onPress,
      )[0]
      .props.onPress();
  });
  expect(getWeeklyPlaylist).toHaveBeenCalledWith(7);
  expect(share.mock.calls[0][0].message).toContain('곡 – 가수 (TJ 9)');
  share.mockRestore();
  act(() => r.unmount());
});

it.each([
  ['an error', () => Promise.reject({response: {status: 500}})],
  ['no playlists', () => Promise.resolve([])],
  ['only empty playlists', () => Promise.resolve([{...rainy, songCount: 0}])],
])('hides the playlist banner on %s', async (_, res) => {
  (getWeeklyPlaylists as jest.Mock).mockImplementation(res);
  mockBoard.current = board({});
  const r = await render();
  expect(texts(r)).not.toContain('이번 주 플리');
  expect(texts(r)).toContain('친구랑 노래방에서');
  act(() => r.unmount());
});

it('opens each game from its icon', async () => {
  mockBoard.current = board({});
  const r = await render();
  const cases: [string, string, object | undefined][] = [
    ['누가 먼저', '_PlaygroundRoulette', {mode: 'order'}],
    ['노래 뽑기', '_PlaygroundSongPick', undefined],
    ['벌칙 룰렛', '_PlaygroundRoulette', {mode: 'penalty'}],
    ['사다리', '_PlaygroundLadder', undefined],
    ['다음 곡 주제', '_PlaygroundRoulette', {mode: 'topic'}],
    ['듀엣 짝꿍', '_PlaygroundDuet', undefined],
    ['최애 월드컵', '_PlaygroundWorldcupThemes', undefined],
  ];
  for (const [label, screen, params] of cases) {
    mockPush.mockClear();
    press(r, label);
    expect(mockPush).toHaveBeenCalledWith(screen, params);
  }
  act(() => r.unmount());
});

it('members strip: invite when empty, names when filled', async () => {
  mockBoard.current = board({});
  const r = await render();
  press(r, '멤버 넣기');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundMembers', undefined);
  act(() => {
    usePartyStore.setState({savedAt: Date.now(), members: ['민수', '지영']});
  });
  const t = texts(r);
  expect(t).toContain('민수');
  expect(t).toContain('지영');
  act(() => r.unmount());
});

it('quiz tile shows progress', async () => {
  (getQuizToday as jest.Mock).mockResolvedValue(quiz({correct: 2}));
  mockBoard.current = board({});
  const r = await render();
  expect(texts(r)).toContain('오늘 2/5');
  press(r, '노래 퀴즈');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundQuiz', undefined);
  act(() => r.unmount());
});

it('quiz tile shows 순위 보기 when finished', async () => {
  (getQuizToday as jest.Mock).mockResolvedValue(quiz({finished: true}));
  mockBoard.current = board({});
  const r = await render();
  expect(texts(r)).toContain('순위 보기');
  press(r, '노래 퀴즈');
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundQuizResult', undefined);
  act(() => r.unmount());
});

it('quiz tile shows 잠시 후 다시 on 503 and does not navigate', async () => {
  (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 503}});
  mockBoard.current = board({});
  const r = await render();
  expect(texts(r)).toContain('잠시 후 다시');
  const tile = r.root.findAll(x => x.props.accessibilityLabel === '노래 퀴즈');
  expect(tile.length).toBeGreaterThan(0);
  expect(tile.every(x => !x.props.onPress)).toBe(true);
  act(() => r.unmount());
});

it('hides worldcup and quiz on an old server (quiz 404), keeps party games', async () => {
  (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 404}});
  mockBoard.current = board({});
  const r = await render();
  const t = texts(r);
  expect(t).not.toContain('최애 월드컵');
  expect(t).not.toContain('노래 퀴즈');
  expect(t).toContain('노래방 MBTI');
  for (const g of GAMES.slice(0, 6)) {
    expect(t).toContain(g);
  }
  expect(t).toContain('커뮤니티');
  act(() => r.unmount());
});

it('shows an empty line under 커뮤니티 with zero posts', async () => {
  mockBoard.current = board({});
  const r = await render();
  expect(texts(r)).toContain('아직 글이 없어요');
  expect(texts(r)).toContain('전체 보기');
  act(() => r.unmount());
});

it('shows an error line under 커뮤니티 on error', async () => {
  (getHotPosts as jest.Mock).mockRejectedValue(new Error('x'));
  mockBoard.current = board({});
  const r = await render();
  expect(texts(r)).toContain('불러오지 못했어요');
  act(() => r.unmount());
});

it('pull to refresh refetches hot posts', async () => {
  mockBoard.current = board({});
  const r = await render();
  (getHotPosts as jest.Mock).mockClear();
  await act(async () => {
    await r.root.findByType(RefreshControl).props.onRefresh();
  });
  expect(getHotPosts).toHaveBeenCalledTimes(1);
  act(() => r.unmount());
});

it('names the tab 놀이터', () => {
  expect(
    require('../src/constants/navigations').mainTabNavigations.PLAYGROUND,
  ).toBe('놀이터');
});

it('코노 방 카드를 누르면 방 화면으로 가고, 당기면 다시 읽는다', async () => {
  mockBoard.current = board({});
  const r = await render();
  r.root
    .find(n => /^코노 방/.test(n.props.accessibilityLabel) && n.props.onPress)
    .props.onPress();
  expect(mockPush).toHaveBeenCalledWith('_PlaygroundRoomStart');
  (getMyRoom as jest.Mock).mockClear();
  await act(async () => {
    await r.root.findByType(RefreshControl).props.onRefresh();
  });
  expect(getMyRoom).toHaveBeenCalledTimes(1);
  act(() => r.unmount());
});

it('다른 언어에서는 한국어뿐인 퀴즈와 영어 제목이 없는 플리를 숨긴다', async () => {
  (getWeeklyPlaylists as jest.Mock).mockResolvedValue([
    rainy,
    {...rainy, playlistId: 8, title: '드라이브', titleEn: 'Night drive'},
  ]);
  mockBoard.current = board({});
  applyLang('en');
  try {
    const r = await render();
    const t = texts(r);
    expect(t).toContain('Night drive');
    expect(t).not.toContain('비 오는 날');
    expect(t).toContain('Ladder');
    expect(t).not.toContain('quiz');
    expect(t).not.toMatch(/[가-힣]/);
    act(() => r.unmount());
  } finally {
    applyLang('ko');
  }
});

const pressLabel = (r: TestRenderer.ReactTestRenderer, label: RegExp) =>
  act(() =>
    r.root
      .findAll(
        x => label.test(x.props.accessibilityLabel) && x.props.onPress,
      )[0]
      .props.onPress(),
  );

it.each([
  [null, '노래방 MBTI, 1분 · 12문제', '_PlaygroundMbti'],
  ['XXXX', '노래방 MBTI, 1분 · 12문제', '_PlaygroundMbti'],
  ['EHNS', '내 유형 EHNS, 고음 폭주 센터, 다시 보기', '_PlaygroundMbtiResult'],
])('MBTI card with saved code %s', async (code, label, screen) => {
  useMbtiStore.setState({code});
  mockBoard.current = board({});
  const r = await render();
  for (const line of label.split(', ')) {
    expect(texts(r)).toContain(line);
  }
  expect(
    r.root.findAllByType('MbtiFigure' as any).map(n => n.props.code),
  ).toEqual(code === 'EHNS' ? ['EHNS'] : []);
  press(r, label);
  expect(mockPush).toHaveBeenCalledWith(screen);
  expect(logTrack).toHaveBeenCalledWith('playground_tile_click', {
    name: 'mbti',
  });
  act(() => r.unmount());
});

it('logs each tile and card by name', async () => {
  (getHotPosts as jest.Mock).mockResolvedValue(hot([post(1)]));
  mockBoard.current = board({handleOnPressPost: jest.fn()});
  const r = await render();
  const cases: [RegExp, string][] = [
    [/^비 오는 날 플리 보기$/, 'playlist'],
    [/^최애 월드컵$/, 'worldcup'],
    [/^노래 퀴즈$/, 'quiz'],
    [/^코노 방/, 'room'],
    [/^코드로 들어가기$/, 'room'],
    [/^누가 먼저$/, 'order'],
    [/^노래 뽑기$/, 'pick'],
    [/^벌칙 룰렛$/, 'penalty'],
    [/^사다리$/, 'ladder'],
    [/^다음 곡 주제$/, 'topic'],
    [/^듀엣 짝꿍$/, 'duet'],
    [/^멤버 넣기$/, 'members'],
    [/^커뮤니티 전체 보기$/, 'community'],
  ];
  for (const [label, name] of cases) {
    (logTrack as jest.Mock).mockClear();
    pressLabel(r, label);
    expect((logTrack as jest.Mock).mock.calls).toEqual([
      ['playground_tile_click', {name}],
    ]);
  }
  (logTrack as jest.Mock).mockClear();
  act(() =>
    r.root
      .find(n => (n.type as string) === 'Text' && n.props.children === '글1')
      .props.onPress(),
  );
  expect((logTrack as jest.Mock).mock.calls).toEqual([
    ['playground_tile_click', {name: 'community'}],
  ]);
  act(() => {
    usePartyStore.setState({savedAt: Date.now(), members: ['민수']});
  });
  for (const label of [/^오늘 멤버 편집$/, /^멤버 넣기$/]) {
    (logTrack as jest.Mock).mockClear();
    pressLabel(r, label);
    expect(logTrack).toHaveBeenCalledWith('playground_tile_click', {
      name: 'members',
    });
  }
  act(() => r.unmount());
});
