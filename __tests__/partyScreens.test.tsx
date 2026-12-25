import React from 'react';
jest.mock('@react-navigation/native', () => ({useFocusEffect: jest.fn()}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: async () => undefined,
    getItem: async () => null,
    removeItem: async () => undefined,
  },
}));
jest.mock('react-native-svg', () => {
  const R = require('react');
  const {View, Text} = require('react-native');
  const C = (p: any) => R.createElement(View, null, p.children);
  return {
    __esModule: true,
    default: C,
    Svg: C,
    G: C,
    Path: C,
    Line: C,
    Polyline: C,
    Circle: C,
    Text: (p: any) => R.createElement(Text, null, p.children),
  };
});
jest.mock('../src/api/pick-api', () => ({getPick: jest.fn()}));
jest.mock('../src/assets/svg/refresh.svg', () => 'Svg');
jest.mock('../src/utils', () => ({
  logPageView: jest.fn(),
  logButtonClick: jest.fn(),
}));

jest.setTimeout(30000);

import {Share, TextInput} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {applyLang} from '../src/i18n';
import usePartyStore from '../src/store/usePartyStore';
import MembersScreen from '../src/screens/playground/MembersScreen';
import RouletteScreen from '../src/screens/playground/RouletteScreen';
import LadderScreen from '../src/screens/playground/LadderScreen';
import DuetScreen from '../src/screens/playground/DuetScreen';
import {getPick} from '../src/api/pick-api';

const push = jest.fn();
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const mounted: TestRenderer.ReactTestRenderer[] = [];
const render = async (el: React.ReactElement) => {
  const qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>{el}</QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 0));
  });
  mounted.push(r);
  return r;
};
const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  const n = r.root.findAll(
    x => x.props.accessibilityLabel === label && x.props.onPress,
  )[0];
  if (!n) {
    throw new Error(`no button ${label}: ${texts(r)}`);
  }
  await act(async () => {
    await n.props.onPress();
  });
};
const nav = (name: string, params?: object) =>
  ({
    navigation: {
      push,
      goBack: jest.fn(),
      addListener: jest.fn(() => jest.fn()),
    },
    route: {name, params},
  } as any);
// the wheel animation is real; let it finish
const settle = async () => {
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 3600));
  });
};

beforeEach(() => {
  push.mockClear();
  usePartyStore.setState({members: []});
  jest.spyOn(Math, 'random').mockReturnValue(0);
});
afterEach(() => {
  mounted.splice(0).forEach(r => act(() => r.unmount()));
  jest.restoreAllMocks();
});

describe('MembersScreen', () => {
  it('adds, ignores duplicates and removes members', async () => {
    const r = await render(<MembersScreen {...nav('m')} />);
    const input = r.root.findByType(TextInput);
    for (const name of ['민수', ' 민수 ', '지영']) {
      await act(async () => input.props.onChangeText(name));
      await press(r, '추가');
    }
    expect(usePartyStore.getState().members).toEqual(['민수', '지영']);
    await press(r, '민수 빼기');
    expect(usePartyStore.getState().members).toEqual(['지영']);
  });
});

describe('RouletteScreen', () => {
  it('asks for members when fewer than two', async () => {
    usePartyStore.setState({savedAt: Date.now(), members: ['민수']});
    const r = await render(<RouletteScreen {...nav('r', {mode: 'order'})} />);
    expect(texts(r)).toContain('멤버를 2명 이상 넣어 주세요');
    await press(r, '멤버 넣기');
    expect(push).toHaveBeenCalledWith('_PlaygroundMembers');
  });

  it('builds the singing order, removing each winner', async () => {
    usePartyStore.setState({
      savedAt: Date.now(),
      members: ['민수', '지영', '현우'],
    });
    const r = await render(<RouletteScreen {...nav('r', {mode: 'order'})} />);
    await press(r, '돌리기');
    await settle();
    expect(texts(r)).toContain('1번 민수');
    await press(r, '돌리기');
    await settle();
    const t = texts(r);
    expect(t).toContain('2번 지영');
    expect(t).toContain('3번 현우'); // last one is placed automatically
    expect(t).toContain('처음부터');
  });

  it('keeps the order usable when members change mid-game', async () => {
    usePartyStore.setState({
      savedAt: Date.now(),
      members: ['민수', '지영', '현우', '수진'],
    });
    const r = await render(<RouletteScreen {...nav('r', {mode: 'order'})} />);
    await press(r, '돌리기');
    await settle(); // 1번 민수
    // 민수 leaves, 지영 too: one person left -> placed last, can restart
    await act(async () => {
      usePartyStore.setState({savedAt: Date.now(), members: ['현우', '수진']});
    });
    await press(r, '돌리기');
    await settle(); // 현우 picked
    let t = texts(r);
    expect(t).not.toContain('민수');
    expect(t).toContain('1번 현우');
    expect(t).toContain('2번 수진');
    expect(t).toContain('처음부터');
    // a latecomer joins after the order is done: they and the auto-placed last
    // one get spun again instead of the game getting stuck
    await act(async () => {
      usePartyStore.setState({
        savedAt: Date.now(),
        members: ['현우', '수진', '늦은'],
      });
    });
    await press(r, '돌리기');
    await settle();
    t = texts(r);
    expect(t).toContain('3번 늦은');
    expect(t).toContain('처음부터');
  });

  it('locks editing while the wheel spins', async () => {
    const r = await render(<RouletteScreen {...nav('r', {mode: 'penalty'})} />);
    const before = texts(r);
    await press(r, '돌리기');
    await press(r, '애교 한 번 빼기');
    expect(
      texts(r)
        .split('|')
        .filter(x => x.endsWith('✕')),
    ).toEqual(before.split('|').filter(x => x.endsWith('✕')));
    await settle();
  });

  it('spins a penalty and lets you add your own', async () => {
    usePartyStore.setState({members: []});
    const r = await render(<RouletteScreen {...nav('r', {mode: 'penalty'})} />);
    await act(async () =>
      r.root.findByType(TextInput).props.onChangeText('노래 한 소절'),
    );
    await press(r, '추가');
    expect(texts(r)).toContain('노래 한 소절');
    await press(r, '돌리기');
    await settle();
    expect(texts(r)).toContain('음료수 쏘기');
  });

  it('turns a topic into a song pick', async () => {
    (Math.random as jest.Mock).mockReturnValue(0.15); // slice 1 of 8
    const r = await render(<RouletteScreen {...nav('r', {mode: 'topic'})} />);
    await press(r, '돌리기');
    await settle();
    expect(texts(r)).toContain('발라드');
    await press(r, '이 주제로 노래 뽑기');
    expect(push).toHaveBeenCalledWith('_PlaygroundSongPick', {genre: 'ballad'});
  });

  it('다른 언어로 보이는 주제도 같은 장르로 이어진다', async () => {
    (Math.random as jest.Mock).mockReturnValue(0.15);
    applyLang('en');
    try {
      const r = await render(<RouletteScreen {...nav('r', {mode: 'topic'})} />);
      await press(r, 'Spin');
      await settle();
      expect(texts(r)).not.toMatch(/[가-힣]/);
      push.mockClear();
      await press(r, 'Draw a song for this theme');
      expect(push).toHaveBeenCalledWith('_PlaygroundSongPick', {
        genre: 'ballad',
      });
    } finally {
      applyLang('ko');
    }
  });
});

describe('LadderScreen', () => {
  it('reveals one result, then all', async () => {
    usePartyStore.setState({savedAt: Date.now(), members: ['민수', '지영']});
    const r = await render(<LadderScreen {...nav('l')} />);
    expect(texts(r)).not.toContain('→');
    await press(r, '민수 결과 보기');
    expect(texts(r)).toMatch(/민수 → (당첨|통과)/);
    await press(r, '전체 결과');
    const t = texts(r);
    expect(t).toMatch(/지영 → (당첨|통과)/);
    expect(t.match(/→ 당첨/g)).toHaveLength(1);
  });
});

describe('DuetScreen', () => {
  const duets = [1, 2, 3].map(n => ({
    rank: n,
    songId: n,
    songName: `듀엣${n}`,
    singerName: `가수${n}`,
    songNumber: n * 11,
    album: '',
  }));

  it('pairs members into teams, each with a duet song', async () => {
    usePartyStore.setState({
      savedAt: Date.now(),
      members: ['a', 'b', 'c', 'd'],
    });
    (getPick as jest.Mock).mockResolvedValue(duets);
    const r = await render(<DuetScreen {...nav('d')} />);
    await press(r, '짝 정하기');
    const t = texts(r);
    expect(getPick).toHaveBeenCalledWith('duet', 'any');
    expect(t).toContain('1팀');
    expect(t).toContain('2팀');
    expect(t.match(/TJ \d+/g)).toHaveLength(2);
  });

  it('swaps one team song for one nobody else has', async () => {
    usePartyStore.setState({
      savedAt: Date.now(),
      members: ['a', 'b', 'c', 'd'],
    });
    (getPick as jest.Mock).mockResolvedValue(duets);
    const r = await render(<DuetScreen {...nav('d')} />);
    await press(r, '짝 정하기');
    const before = texts(r).match(/듀엣\d/g)!;
    await press(r, '1팀 곡 바꾸기');
    const after = texts(r).match(/듀엣\d/g)!;
    expect(after[1]).toBe(before[1]);
    expect(new Set(after).size).toBe(2);
    expect(after[0]).not.toBe(before[0]);
  });

  it('shares the teams and songs', async () => {
    usePartyStore.setState({savedAt: Date.now(), members: ['a', 'b']});
    (getPick as jest.Mock).mockResolvedValue(duets);
    const share = jest.spyOn(Share, 'share').mockResolvedValue({} as any);
    const r = await render(<DuetScreen {...nav('d')} />);
    await press(r, '짝 정하기');
    await press(r, '결과 공유');
    expect(share.mock.calls[0][0]).toMatchObject({
      message: expect.stringMatching(/1팀 (a & b|b & a) — 듀엣\d/),
    });
    expect(share.mock.calls[0][0].message).toMatch(
      /\nhttps:\/\/linktr\.ee\/singsong7$/,
    );
  });

  it('says so when duet songs fail to load', async () => {
    usePartyStore.setState({savedAt: Date.now(), members: ['a', 'b']});
    (getPick as jest.Mock).mockRejectedValue(new Error('400'));
    const r = await render(<DuetScreen {...nav('d')} />);
    await press(r, '짝 정하기');
    expect(texts(r)).toContain('듀엣곡을 불러오지 못했어요');
  });
});
