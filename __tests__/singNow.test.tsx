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
import {FlatList, StyleSheet} from 'react-native';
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

const mountModule = async () => {
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <SingNowModule onPressSongButton={jest.fn()} refreshing={false} />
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
