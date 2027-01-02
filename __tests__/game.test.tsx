jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: async () => undefined,
    getItem: async () => null,
    removeItem: async () => undefined,
  },
}));
jest.mock('../src/utils/amplitude', () => ({logTrack: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/api/game-api', () => ({
  getQuizToday: jest.fn(),
  getWeeklyPlaylists: jest.fn(),
}));

// the components barrel drags in native-only modules; PostList only needs PostItem
jest.mock('../src/components', () => ({PostItem: () => null}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {StyleSheet, Text} from 'react-native';
import {
  applyThemeMode,
  contrast,
  designatedColor,
} from '../src/constants/colors';
import {
  bracketState,
  quizShareText,
  worldcupShareText,
} from '../src/utils/game';
import {
  PartyGames,
  SoloGames,
} from '../src/components/module/PlaygroundGameCards';
import {PostList} from '../src/components/list/PostList';
import {getQuizToday, getWeeklyPlaylists} from '../src/api/game-api';

const STORE = 'https://linktr.ee/singsong7';

describe('share text', () => {
  it('quiz', () => {
    expect(
      quizShareText('2026-12-15', [true, true, false, true, true], 3),
    ).toBe(
      `🎤 싱송생송 오늘의 퀴즈 12/15  4/5\n🟩🟩🟥🟩🟩  🔥3일 연속\n${STORE}`,
    );
    expect(
      quizShareText('2026-01-05', [false, false, false, false, false], 0),
    ).toContain('1/5  0/5');
  });
  it('worldcup', () => {
    const w = {songId: 1, title: '제목', artist: '가수'};
    expect(worldcupShareText('발라드 월드컵', w, false)).toBe(
      `🏆 내 발라드 월드컵 우승: 제목 - 가수\n${STORE}`,
    );
    expect(worldcupShareText('가수 월드컵', w, true)).toBe(
      `🏆 내 가수 월드컵 우승: 가수\n${STORE}`,
    );
  });
});

describe('bracketState', () => {
  const r1 = [0, 2, 4, 6, 8, 10, 12, 14];
  it('walks the rounds', () => {
    expect(bracketState(16, [])).toEqual({
      round: '16강',
      match: 1,
      matches: 8,
      pair: [0, 1],
    });
    expect(bracketState(16, r1)).toEqual({
      round: '8강',
      match: 1,
      matches: 4,
      pair: [0, 2],
    });
    expect(bracketState(16, [...r1, 0, 4, 8, 12]).round).toBe('4강');
    expect(bracketState(16, [...r1, 0, 4, 8, 12, 0, 8]).round).toBe('결승');
    expect(bracketState(16, [...r1, 0, 4, 8, 12, 0, 8, 8]).pair).toBeNull();
  });
});

const mounted: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
  jest.clearAllMocks();
});
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const mount = async (el: React.ReactElement) => {
  const qc = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>{el}</QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 0)); // let react-query's batched notify land
  });
  mounted.push(r);
  return r;
};
const nav = {push: jest.fn()} as any;
const today = {
  date: '2026-12-15',
  opened: 0,
  answered: 0,
  correct: 0,
  finished: false,
  streak: 2,
  rank: 0,
};

const playlists = [
  {
    playlistId: 7,
    title: '비 오는 날',
    description: '',
    publishOn: '2026-12-21',
    songCount: 12,
    covers: [],
  },
];

describe('SoloGames · PartyGames', () => {
  afterAll(() => applyThemeMode('dark'));
  const colorOf = (r: TestRenderer.ReactTestRenderer, label: string) => {
    const n = r.root.findAll(
      x =>
        (x.type as string) === 'Text' &&
        [].concat(x.props.children).join('') === label,
    )[0];
    return StyleSheet.flatten(n.props.style).color as string;
  };
  const cards = () => (
    <>
      <SoloGames navigation={nav} />
      <PartyGames navigation={nav} />
    </>
  );
  it.each(['light', 'dark'] as const)(
    'keeps text readable in %s mode',
    async mode => {
      applyThemeMode(mode);
      (getQuizToday as jest.Mock).mockResolvedValue(today);
      (getWeeklyPlaylists as jest.Mock).mockResolvedValue(playlists);
      const r = await mount(cards());
      const c = designatedColor;
      const pairs: [string, string][] = [
        ['이번 주 플리', c.ACCENT],
        ['비 오는 날', c.ACCENT],
        ['12곡', c.ACCENT],
        ['공유', c.ON_ACCENT],
        ['누가 먼저', c.BG],
        ['노래 퀴즈', c.BG],
        ['오늘 0/5', c.BG],
        ['오늘 멤버', c.BG],
        ['같이 온 사람 넣기', c.SURFACE],
        ['한 번 넣으면 룰렛·사다리·듀엣이 바로 돌아가요', c.SURFACE],
      ];
      for (const [label, bg] of pairs)
        expect([label, contrast(colorOf(r, label), bg) >= 4.5]).toEqual([
          label,
          true,
        ]);
    },
  );
  it('retries the quiz from its tile after a network error', async () => {
    applyThemeMode('dark');
    (getQuizToday as jest.Mock).mockRejectedValue(new Error('network'));
    (getWeeklyPlaylists as jest.Mock).mockResolvedValue([]);
    const r = await mount(cards());
    expect(texts(r)).toContain('잠시 후 다시');
    (getQuizToday as jest.Mock).mockClear();
    await act(async () => {
      r.root.findByProps({accessibilityLabel: '노래 퀴즈'}).props.onPress();
    });
    expect(getQuizToday).toHaveBeenCalledTimes(1);
  });
  it('renders no tile row when there are no solo tiles', async () => {
    (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 404}});
    (getWeeklyPlaylists as jest.Mock).mockResolvedValue([]);
    const r = await mount(<SoloGames navigation={nav} />);
    expect((r.toJSON() as any).children).toBeNull();
  });
  it('marks the quiz tile disabled on 503', async () => {
    (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 503}});
    (getWeeklyPlaylists as jest.Mock).mockResolvedValue([]);
    const r = await mount(cards());
    const tile = r.root.findByProps({accessibilityLabel: '노래 퀴즈'});
    expect(tile.props.accessibilityState).toEqual({disabled: true});
  });
});

describe('PostList header', () => {
  it('renders ListHeaderComponent above the list', async () => {
    const r = await mount(
      <PostList
        posts={[]}
        handleOnPressPost={jest.fn()}
        handleRefreshPost={jest.fn()}
        onRefresh={jest.fn()}
        isLoading={false}
        refreshing={false}
        ListHeaderComponent={<Text>헤더</Text>}
      />,
    );
    expect(texts(r)).toContain('헤더');
  });
});
