jest.mock('../src/api/game-api', () => ({
  getQuizToday: jest.fn(),
  getWorldcupThemes: jest.fn(),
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
import {PlaygroundGameCards} from '../src/components/module/PlaygroundGameCards';
import {PostList} from '../src/components/list/PostList';
import {getQuizToday, getWorldcupThemes} from '../src/api/game-api';

const STORE =
  'https://play.google.com/store/apps/details?id=com.singsongsangsong_frontend';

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
    const w = {title: '제목', artist: '가수'};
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
const themes = [
  {key: 'artist', name: '가수 월드컵', cover: ''},
  {key: 'ballad', name: '발라드 월드컵', cover: ''},
  {key: 'carol', name: '캐롤 월드컵', cover: ''},
  {key: 'x', name: '넷째 월드컵', cover: ''},
];
const today = {
  date: '2026-12-15',
  opened: 0,
  answered: 0,
  correct: 0,
  finished: false,
  streak: 2,
  rank: 0,
};

describe('PlaygroundGameCards', () => {
  it('shows streak chip, theme cards without the 월드컵 tail, machine and tiles', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue(today);
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const r = await mount(
      <PlaygroundGameCards
        navigation={nav}
        isGuest={false}
        goLogin={jest.fn()}
      />,
    );
    const t = texts(r);
    expect(t).toContain('출석 2일째');
    expect(t).toContain('|가수|');
    expect(t).toContain('레버 돌리기');
    expect(t).toContain('오늘 0/5');
    expect(t).not.toContain('코노 지도');
    expect(t).not.toContain('랜덤 노래');
    for (const l of [
      '가수 월드컵 하기',
      '레버 돌리기',
      '노래 퀴즈',
      '내 노래방 카드 보기',
    ])
      expect(
        r.root.findAllByProps({accessibilityLabel: l}).length,
      ).toBeGreaterThan(0);
  });
  it('opens my karaoke card from its row', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue(today);
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const r = await mount(
      <PlaygroundGameCards
        navigation={nav}
        isGuest={false}
        goLogin={jest.fn()}
      />,
    );
    act(() =>
      r.root
        .findByProps({accessibilityLabel: '내 노래방 카드 보기'})
        .props.onPress(),
    );
    expect(nav.push).toHaveBeenCalledWith('_PlaygroundMyCard', undefined);
  });
  it('shows no streak while loading', async () => {
    (getQuizToday as jest.Mock).mockReturnValue(new Promise(() => {}));
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const t = texts(
      await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={false}
          goLogin={jest.fn()}
        />,
      ),
    );
    expect(t).not.toContain('출석');
  });
  it('says retry later on a network error, not streak 0', async () => {
    (getQuizToday as jest.Mock).mockRejectedValue(new Error('network'));
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const t = texts(
      await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={false}
          goLogin={jest.fn()}
        />,
      ),
    );
    expect(t).toContain('잠시 후 다시');
    expect(t).not.toContain('출석');
  });
  it('does not render the member record while guest state is unknown', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue(today);
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const t = texts(
      await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={null}
          goLogin={jest.fn()}
        />,
      ),
    );
    expect(t).not.toContain('출석');
    expect(t).not.toContain('로그인하고');
  });
  it('shows the finished summary', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue({
      ...today,
      finished: true,
      correct: 4,
      rank: 3,
    });
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const t = texts(
      await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={false}
          goLogin={jest.fn()}
        />,
      ),
    );
    expect(t).toContain('순위 보기');
  });
  it('renders nothing on 404', async () => {
    (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 404}});
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const r = await mount(
      <PlaygroundGameCards
        navigation={nav}
        isGuest={false}
        goLogin={jest.fn()}
      />,
    );
    expect(r.toJSON()).toBeNull();
  });
  it('renders nothing when themes 404', async () => {
    (getQuizToday as jest.Mock).mockResolvedValue(today);
    (getWorldcupThemes as jest.Mock).mockRejectedValue({
      response: {status: 404},
    });
    expect(
      (
        await mount(
          <PlaygroundGameCards
            navigation={nav}
            isGuest={false}
            goLogin={jest.fn()}
          />,
        )
      ).toJSON(),
    ).toBeNull();
  });
  it('says retry later on 503 and keeps the world cup row', async () => {
    (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 503}});
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const t = texts(
      await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={false}
          goLogin={jest.fn()}
        />,
      ),
    );
    expect(t).toContain('잠시 후 다시');
    expect(t).toContain('|가수|');
  });
});

describe('PlaygroundGameCards fixes', () => {
  afterAll(() => applyThemeMode('dark'));
  const colorOf = (r: TestRenderer.ReactTestRenderer, label: string) => {
    const n = r.root.findAll(
      x =>
        (x.type as string) === 'Text' &&
        [].concat(x.props.children).join('') === label,
    )[0];
    return StyleSheet.flatten(n.props.style).color as string;
  };
  it.each(['light', 'dark'] as const)(
    'keeps text readable in %s mode',
    async mode => {
      applyThemeMode(mode);
      (getQuizToday as jest.Mock).mockResolvedValue(today);
      (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
      const r = await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={false}
          goLogin={jest.fn()}
        />,
      );
      const c = designatedColor;
      // 0.55 black scrim over a white photo: worst case behind the label
      const pairs: [string, string][] = [
        ['월드컵', '#737373'],
        ['출석 2일째', c.BG],
        ['노래 퀴즈', c.SURFACE],
        ['내 노래방 카드', c.SURFACE],
        ['레버 돌리기', c.TJORANGE],
      ];
      for (const [label, bg] of pairs)
        expect(contrast(colorOf(r, label), bg)).toBeGreaterThanOrEqual(4.5);

      (getWorldcupThemes as jest.Mock).mockResolvedValue([]);
      const r2 = await mount(
        <PlaygroundGameCards
          navigation={nav}
          isGuest={false}
          goLogin={jest.fn()}
        />,
      );
      for (const label of ['최애 월드컵', '둘 중 더 좋은 쪽을 골라 1등 찾기'])
        expect(
          contrast(colorOf(r2, label), c.SECONDARY),
        ).toBeGreaterThanOrEqual(4.5);
    },
  );
  it('retries the quiz from its tile after a network error', async () => {
    applyThemeMode('dark');
    (getQuizToday as jest.Mock).mockRejectedValue(new Error('network'));
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const r = await mount(
      <PlaygroundGameCards
        navigation={nav}
        isGuest={false}
        goLogin={jest.fn()}
      />,
    );
    (getQuizToday as jest.Mock).mockClear();
    await act(async () => {
      r.root.findByProps({accessibilityLabel: '노래 퀴즈'}).props.onPress();
    });
    expect(getQuizToday).toHaveBeenCalledTimes(1);
  });
  it('marks the quiz tile disabled on 503', async () => {
    (getQuizToday as jest.Mock).mockRejectedValue({response: {status: 503}});
    (getWorldcupThemes as jest.Mock).mockResolvedValue(themes);
    const r = await mount(
      <PlaygroundGameCards
        navigation={nav}
        isGuest={false}
        goLogin={jest.fn()}
      />,
    );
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
