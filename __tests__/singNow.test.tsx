jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/api/keep-api', () => ({getKeepV2: jest.fn()}));
jest.mock('../src/api/song-api', () => ({getSingNow: jest.fn()}));
jest.mock('../src/hooks/usePreference', () => ({
  __esModule: true,
  default: () => ({preference: mockPref.current, save: jest.fn()}),
}));
jest.mock('../src/store/useMemberStore', () => ({
  __esModule: true,
  default: (sel: (s: {provider: string}) => unknown) =>
    sel({provider: mockProvider.current}),
}));
const mockPref: {current: object | undefined} = {current: undefined};
const mockProvider = {current: 'KAKAO_KEY'};

import React from 'react';
import {AppState, FlatList, StyleSheet} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {mergeSingNow} from '../src/utils/singNow';
import {SingNowModule} from '../src/components/module/SingNowModule';
import {SingNowCard} from '../src/components/card/SingNowCard';
import {getKeepV2} from '../src/api/keep-api';
import {getSingNow} from '../src/api/song-api';
import {applyLang} from '../src/i18n';
import type {Song} from '../src/types';

const song = (id: number, reasons?: string[]): Song => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  reasons,
});
const keep = (id: number) => song(id);
const rec = (id: number, reason: string) => song(id, [reason]);

const mounted: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
  jest.clearAllMocks();
  mockPref.current = undefined;
  mockProvider.current = 'KAKAO_KEY';
});
const keeps = (songs: Song[]) => ({data: {songs}});

// host Text contents in render order
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const mountModule = async (onPressSongButton: jest.Mock = jest.fn()) => {
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <SingNowModule
          onPressSongButton={onPressSongButton}
          refreshing={false}
        />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 50)); // let the queries settle
  });
  mounted.push(r!);
  return r!;
};

test('추천이 먼저, 같은 곡은 한 번', () => {
  const out = mergeSingNow(
    [keep(1), keep(2)],
    [rec(2, '발라드라서'), rec(3, '이별 노래')],
  );
  expect(out.map(x => x.songId)).toEqual([2, 3, 1]);
  expect(out[0].kept).toBe(true); // 추천이면서 보관곡
  expect(out[0].reason).toBe('발라드라서');
  expect(out[1].kept).toBe(false);
  const many = Array.from({length: 40}, (_, i) => keep(i));
  expect(mergeSingNow(many, [])).toHaveLength(30);
});

test('추천이 실패하면 보관곡만, 보관곡도 없으면 모듈을 그리지 않는다', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
  (getSingNow as jest.Mock).mockRejectedValue(new Error('down'));
  const json = texts(await mountModule());
  expect(json).toContain('노래1');
  expect(json).toContain('보관한 곡');
  expect(json).not.toContain('취향 고르기');

  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  const empty = await mountModule();
  expect(empty.toJSON()).toBeNull();

  (getSingNow as jest.Mock).mockResolvedValue({songs: [], needsTaste: false});
  const emptyOk = await mountModule();
  expect(emptyOk.toJSON()).toBeNull();
});

test('needsTaste면 취향 고르기 카드가 맨 앞', async () => {
  mockPref.current = {vocalRange: null, preferEasy: false, tags: []};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
  (getSingNow as jest.Mock).mockResolvedValue({songs: [], needsTaste: true});
  const json = texts(await mountModule());
  expect(json).toContain('취향 고르기');
  expect(json.indexOf('취향 고르기')).toBeLessThan(json.indexOf('노래1'));

  (getSingNow as jest.Mock).mockResolvedValue({
    songs: [rec(2, '발라드')],
    needsTaste: false,
  });
  const noTaste = texts(await mountModule());
  expect(noTaste).not.toContain('취향 고르기');
  expect(noTaste).toContain('발라드');
});

test('카드에서 번호 글자가 제목보다 크다', () => {
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <SingNowCard
        item={{...rec(7, '발라드'), reason: '발라드', kept: false}}
        onPress={jest.fn()}
      />,
    );
  });
  const size = (t: string) =>
    StyleSheet.flatten(
      r!.root.find(
        n => typeof n.type === 'string' && String(n.props.children) === t,
      ).props.style,
    ).fontSize as number;
  expect(size('1007')).toBeGreaterThan(size('노래7'));
});

test('취향이 아직 안 불러와졌으면 취향 바꾸기를 숨긴다', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
  (getSingNow as jest.Mock).mockResolvedValue({songs: [], needsTaste: false});
  expect(texts(await mountModule())).not.toContain('취향 바꾸기');

  mockPref.current = {vocalRange: 'mid', preferEasy: false, tags: ['ballad']};
  expect(texts(await mountModule())).toContain('취향 바꾸기');
});

test('게스트도 보관곡을 부르고, 취향이 불러와지면 취향 고르기를 본다', async () => {
  mockProvider.current = '';
  mockPref.current = {vocalRange: 'mid', preferEasy: false, tags: []};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
  (getSingNow as jest.Mock).mockResolvedValue({
    songs: [rec(2, '발라드')],
    needsTaste: true,
  });
  const json = texts(await mountModule());
  expect(getKeepV2).toHaveBeenCalled();
  expect(json).toContain('노래1');
  expect(json).toContain('노래2');
  expect(json).toContain('취향 고르기');
  expect(json).toContain('취향 바꾸기');
});

test('취향이 아직 안 불러와졌으면 취향 고르기 카드를 숨긴다', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
  (getSingNow as jest.Mock).mockResolvedValue({songs: [], needsTaste: true});
  const json = texts(await mountModule());
  expect(json).toContain('노래1');
  expect(json).not.toContain('취향 고르기');
});

test('기준 줄과 다른 곡 보기', async () => {
  mockPref.current = {
    vocalRange: null,
    preferEasy: false,
    tags: ['ballads'],
    singGender: 'male',
    singGenderChosen: true,
  };
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock).mockResolvedValue({
    songs: [rec(2, '발라드')],
    needsTaste: false,
    basis: '발라드 · 남자 노래',
  });
  const r = await mountModule();
  expect(texts(r)).toContain('발라드 · 남자 노래');
  expect(texts(r)).not.toContain('남자/여자 노래 고르기');
  expect(getSingNow).toHaveBeenCalledTimes(1);
  await act(async () => {
    r.root.findByProps({testID: 'singnow-more'}).props.onPress();
    await new Promise<void>(res => setTimeout(res, 50));
  });
  expect(getSingNow).toHaveBeenCalledTimes(2);
});

test('다른 곡 보기를 누르면 새 추천을 받아 목록을 맨 앞으로 돌린다', async () => {
  mockPref.current = {
    vocalRange: null,
    preferEasy: false,
    tags: [],
    singGender: 'male',
    singGenderChosen: true,
  };
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
  (getSingNow as jest.Mock)
    .mockResolvedValueOnce({
      songs: [rec(2, '발라드')],
      needsTaste: false,
      basis: 'a',
    })
    .mockResolvedValueOnce({
      songs: [rec(3, '신곡')],
      needsTaste: false,
      basis: 'a',
    });
  const r = await mountModule();
  const scroll = jest.spyOn(
    r.root.findByType(FlatList).instance,
    'scrollToOffset',
  );
  await act(async () => {
    r.root.findByProps({testID: 'singnow-more'}).props.onPress();
    await new Promise<void>(res => setTimeout(res, 50));
  });
  expect(getSingNow).toHaveBeenCalledTimes(2);
  expect(amplitude.track).toHaveBeenCalledWith('sing_now_more');
  expect(scroll).toHaveBeenCalledWith({offset: 0, animated: true});
  const json = texts(r);
  expect(json.indexOf('노래3')).toBeLessThan(json.indexOf('노래1'));
});

test('성별을 안 골랐으면 기준 줄 대신 고르기 링크가 시트를 연다', async () => {
  mockPref.current = {
    vocalRange: null,
    preferEasy: false,
    tags: ['ballads'],
    singGender: 'male',
    singGenderChosen: false,
  };
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock).mockResolvedValue({
    songs: [rec(2, '발라드')],
    needsTaste: false,
    basis: '발라드 · 남자 노래',
  });
  const r = await mountModule();
  expect(texts(r)).toContain('남자/여자 노래 고르기');
  expect(texts(r)).not.toContain('발라드 · 남자 노래');
  await act(async () => {
    r.root.findByProps({testID: 'singnow-pick-gender'}).props.onPress();
  });
  expect(texts(r)).toContain('주로 부르는 노래');
});

it('SingNowCard puts 불렀어요 left of 몰라요 in one row', () => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <SingNowCard
        item={{...rec(7, '발라드'), reason: '발라드', kept: false}}
        onPress={jest.fn()}
        onToggleSung={jest.fn()}
        onUnknown={jest.fn()}
      />,
    );
  });
  const row = r.root.find(
    n => typeof n.type === 'string' && n.props.testID === 'sing-unknown-row',
  );
  expect(StyleSheet.flatten(row.props.style).flexDirection).toBe('row');
  const labels = row
    .findAll(n => typeof n.type === 'string' && n.props.accessibilityLabel)
    .map(n => n.props.accessibilityLabel);
  expect(labels).toEqual(['불렀어요', '몰라요']);
});

it('외국어 카드의 두 줄짜리 원제가 아래에서 잘리지 않는다', () => {
  applyLang('zh');
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <SingNowCard
        item={{...rec(7, '발라드'), reason: '발라드', kept: false}}
        onPress={jest.fn()}
      />,
    );
  });
  applyLang('ko');
  const sub = r.root.find(
    n =>
      typeof n.type === 'string' && String(n.props.children).includes('가수7'),
  );
  const style = StyleSheet.flatten(sub.props.style);
  expect(style.height).toBeUndefined();
  expect(style.minHeight).toBe(36);
});

test('고른 기준 줄도 앱 언어로 보인다', async () => {
  mockPref.current = {tags: ['dance'], singGender: 'male', easyFirst: false};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock).mockResolvedValue({
    songs: [rec(1, '신나는')],
    needsTaste: false,
    basis: '신나는·발라드 · 남자 노래 · 보관한 곡 포함',
  });
  applyLang('en');
  try {
    const out = texts(await mountModule());
    expect(out).toContain('Upbeat·Ballads · Male songs · Saved songs included');
  } finally {
    applyLang('ko');
  }
});

const viewed = (id: number) => rec(id, '최근 본 곡');

test('최근 본 곡이 맨 앞이고 같은 곡은 한 번만', () => {
  const out = mergeSingNow(
    [keep(1), keep(9)],
    [rec(1, '발라드'), rec(2, '밴드')],
    [viewed(1), viewed(3)],
  );
  expect(out.map(x => [x.songId, x.source, x.reason, x.kept])).toEqual([
    [1, 'recent', '최근 본 곡', true],
    [3, 'recent', '최근 본 곡', false],
    [2, 'recommend', '밴드', false],
    [9, 'keep', undefined, true],
  ]);
});

const withRecent = (songs: Song[]) => ({
  songs,
  recent: [viewed(5)],
  needsTaste: false,
  basis: '노래5와 비슷 · 밴드 · 남자 노래',
});

test('다른 곡 보기를 누르면 최근 본 곡은 빠지고 새 추천만 남는다', async () => {
  mockPref.current = {tags: [], singGender: 'male', singGenderChosen: true};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock)
    .mockResolvedValueOnce(withRecent([rec(2, '밴드')]))
    .mockResolvedValueOnce(withRecent([rec(3, '밴드')]));
  const r = await mountModule();
  expect(texts(r)).toContain('최근 본 곡');
  expect(texts(r).indexOf('1005')).toBeLessThan(texts(r).indexOf('1002'));
  await act(async () => {
    r.root.findByProps({testID: 'singnow-more'}).props.onPress();
    await new Promise<void>(res => setTimeout(res, 50));
  });
  expect(texts(r)).not.toContain('최근 본 곡');
  expect(texts(r)).toContain('1003');
});

test('30분 넘게 지나 돌아오면 새로 받아 최근 본 곡을 다시 보인다', async () => {
  const listen = AppState.addEventListener as jest.Mock; // RN jest 설정이 이미 가짜로 바꿔 둔 것
  const now = jest.spyOn(Date, 'now');
  const start = 1_800_000_000_000;
  now.mockReturnValue(start);
  mockPref.current = {tags: [], singGender: 'male', singGenderChosen: true};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock).mockResolvedValue(withRecent([rec(2, '밴드')]));
  try {
    const r = await mountModule();
    const settle = () =>
      act(async () => {
        await new Promise<void>(res => setTimeout(res, 50));
      });
    const back = async (minutes: number) => {
      now.mockReturnValue(start + minutes * 60_000);
      act(() =>
        // 마지막 것만 살아 있다: 앞의 것은 목록을 새로 받을 때 떼었다
        listen.mock.calls
          .filter(c => c[0] === 'change')
          .pop()[1]('active'),
      );
      await settle();
    };
    await act(async () => {
      r.root.findByProps({testID: 'singnow-more'}).props.onPress();
    });
    await settle();
    expect(getSingNow).toHaveBeenCalledTimes(2);
    await back(29);
    expect(getSingNow).toHaveBeenCalledTimes(2); // 고르던 목록은 그대로
    expect(texts(r)).not.toContain('최근 본 곡');
    await back(31);
    expect(getSingNow).toHaveBeenCalledTimes(3);
    expect(texts(r)).toContain('최근 본 곡');
  } finally {
    now.mockRestore();
  }
});

test('누른 카드가 어디서 왔는지 넘긴다', async () => {
  mockPref.current = {tags: [], singGender: 'male', singGenderChosen: true};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(9)]));
  (getSingNow as jest.Mock).mockResolvedValue(withRecent([rec(2, '밴드')]));
  const onPress = jest.fn();
  const r = await mountModule(onPress);
  act(() => r.root.findAllByType(SingNowCard).forEach(c => c.props.onPress()));
  expect(onPress.mock.calls.map(c => [c[0], c[9]])).toEqual([
    [5, 'recent'],
    [2, 'recommend'],
    [9, 'keep'],
  ]);
});

test('최근 본 곡 글자와 기준 줄이 영어로 보인다', async () => {
  mockPref.current = {tags: [], singGender: 'male', singGenderChosen: true};
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock).mockResolvedValue(withRecent([rec(2, '밴드')]));
  applyLang('en');
  try {
    const out = texts(await mountModule());
    expect(out).toContain('Recently viewed');
    expect(out).toContain('Similar to 노래5 · Band · Male songs');
  } finally {
    applyLang('ko');
  }
});

const pressMore = (r: TestRenderer.ReactTestRenderer) =>
  act(async () => {
    r.root.findByProps({testID: 'singnow-more'}).props.onPress();
    await new Promise<void>(res => setTimeout(res, 50));
  });

test('다른 곡을 못 받았으면 최근 본 곡을 그대로 둔다', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock)
    .mockResolvedValueOnce(withRecent([rec(2, '밴드')]))
    .mockRejectedValueOnce(new Error('offline'));
  const r = await mountModule();
  await pressMore(r);
  expect(getSingNow).toHaveBeenCalledTimes(2);
  expect(texts(r)).toContain('최근 본 곡');
});

test('추천에 최근 본 곡이 섞여 와도 다른 곡 보기 뒤에는 안 보인다', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock).mockResolvedValue(
    withRecent([rec(5, '밴드'), rec(2, '밴드')]),
  );
  const r = await mountModule();
  await pressMore(r);
  expect(texts(r)).toContain('1002');
  expect(texts(r)).not.toContain('1005');
});

test('다른 곡을 받는 사이에 당겨서 새로고침하면 최근 본 곡이 남는다', async () => {
  (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
  (getSingNow as jest.Mock)
    .mockResolvedValueOnce(withRecent([rec(2, '밴드')]))
    .mockReturnValueOnce(new Promise(() => {}))
    .mockResolvedValueOnce(withRecent([rec(3, '밴드')]));
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  const ui = (refreshing: boolean) => (
    <QueryClientProvider client={client}>
      <SingNowModule onPressSongButton={jest.fn()} refreshing={refreshing} />
    </QueryClientProvider>
  );
  const wait = () => new Promise<void>(res => setTimeout(res, 50));
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(ui(false));
  });
  await act(wait);
  mounted.push(r);
  await pressMore(r);
  await act(async () => {
    r.update(ui(true));
  });
  await act(wait);
  expect(getSingNow).toHaveBeenCalledTimes(3);
  expect(texts(r)).toContain('1003');
  expect(texts(r)).toContain('최근 본 곡');
});

test('외국어 화면은 취향 고르기 카드를 안 보이고, 담은 곡도 없으면 줄을 숨긴다', async () => {
  mockPref.current = {vocalRange: null, preferEasy: false, tags: []};
  (getSingNow as jest.Mock).mockResolvedValue({songs: [], needsTaste: true});
  applyLang('en');
  try {
    (getKeepV2 as jest.Mock).mockResolvedValue(keeps([keep(1)]));
    const kept = texts(await mountModule());
    expect(kept).toContain('1001');
    expect(kept).not.toContain('Choose my taste');
    (getKeepV2 as jest.Mock).mockResolvedValue(keeps([]));
    expect((await mountModule()).toJSON()).toBeNull();
  } finally {
    applyLang('ko');
  }
});
