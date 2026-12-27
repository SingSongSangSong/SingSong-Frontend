jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {getItem: jest.fn(), setItem: jest.fn()},
}));
jest.mock('@amplitude/analytics-react-native', () => ({track: jest.fn()}));
jest.mock('../src/api/song-api', () => ({getStarterSongs: jest.fn()}));

import React from 'react';
import {FlatList, Modal} from 'react-native';
import * as amplitude from '@amplitude/analytics-react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import TestRenderer, {act} from 'react-test-renderer';
import {getStarterSongs} from '../src/api/song-api';
import {SingNowCard} from '../src/components/card/SingNowCard';
import {StarterModule} from '../src/components/module/StarterModule';
import type {SongKind} from '../src/constants/songKinds';
import {applyLang} from '../src/i18n';
import useBigNumberStore from '../src/store/useBigNumberStore';
import {useLangStore} from '../src/store/useLangStore';
import {useSongKindsStore} from '../src/store/useSongKindsStore';

const ask = getStarterSongs as jest.Mock;
const track = amplitude.track as jest.Mock;
const onPressSong = jest.fn();
const songs = (kind: SongKind, n: number) =>
  Array.from({length: n}, (_, i) => ({
    songId: i + 1,
    songNumber: 1001 + i,
    songName: `${kind} ${i + 1}`,
    singerName: 'IU',
    album: '',
    isMr: false,
    kind,
  }));

let r: TestRenderer.ReactTestRenderer;
let client: QueryClient;
const settle = () =>
  act(async () => {
    await new Promise<void>(done => setTimeout(done, 60));
  });
const ui = (refreshing = false) => (
  <QueryClientProvider client={client}>
    <StarterModule onPressSong={onPressSong} refreshing={refreshing} />
  </QueryClientProvider>
);
const mount = async () => {
  client = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  await act(async () => {
    r = TestRenderer.create(ui());
  });
};
const texts = () =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''));
const button = (label: string) =>
  r.root.findAll(
    n =>
      typeof n.type !== 'string' &&
      n.props.onPress &&
      (n.props.accessibilityLabel === label ||
        n.findAll(
          c => (c.type as string) === 'Text' && c.props.children === label,
        ).length > 0),
  );
const tap = async (label: string) => {
  const all = button(label);
  await act(async () => all[all.length - 1].props.onPress()); // 글자를 바로 감싼 버튼
};

beforeEach(() => {
  jest.clearAllMocks();
  applyLang('en');
  useLangStore.setState({lang: 'en'});
  useSongKindsStore.setState({chosen: null});
  ask.mockImplementation(async (kinds: SongKind[]) => songs(kinds[0], 25));
});
afterEach(() => {
  act(() => r.unmount());
  client.clear();
  useBigNumberStore.setState({song: null});
  applyLang('ko');
  useLangStore.setState({lang: 'ko'});
});

it('대표곡 20곡을 보이고, 카드는 곡 화면을, 번호는 큰 번호를 연다', async () => {
  await mount();
  await settle();
  expect(texts()).toContain('Songs you may know');
  expect(r.root.findByType(FlatList).props.data).toHaveLength(20);
  const card = r.root.findAllByType(SingNowCard)[0];
  act(() => card.props.onPress());
  expect(onPressSong).toHaveBeenCalledWith(
    expect.objectContaining({songId: 1, songNumber: 1001, kind: 'kpop'}),
  );
  expect(track.mock.calls).toEqual([
    ['starter_song_click', {from: 'home', kind: 'kpop'}],
  ]);
  act(() =>
    card
      .findAll(
        n =>
          typeof n.type !== 'string' &&
          n.props.accessibilityLabel === '1001 Show the number large' &&
          n.props.onPress,
      )[0]
      .props.onPress(),
  );
  expect(useBigNumberStore.getState().song?.songNumber).toBe(1001);
  expect(onPressSong).toHaveBeenCalledTimes(1);
});

it('종류를 바꾸면 새 종류의 곡이 오고, 하나도 안 고르면 저장할 수 없다', async () => {
  await mount();
  await settle();
  await tap('Change styles');
  expect(texts()).toContain('What do you like to sing?');
  await tap('K-pop');
  await tap('Pop');
  const save = button('Save').pop()!;
  expect(save.props.disabled).toBe(true);
  await tap('日本の曲');
  await tap('Save');
  await settle();
  expect(r.root.findAllByType(Modal)).toHaveLength(0);
  expect(useSongKindsStore.getState().chosen).toEqual(['jpop']);
  expect(ask).toHaveBeenLastCalledWith(['jpop']);
  expect(track).toHaveBeenCalledWith('song_kinds_change', {kinds: ['jpop']});
  expect(r.root.findAllByType(SingNowCard)[0].props.item.kind).toBe('jpop');
});

it('저장하지 않고 닫으면 고른 것이 남지 않는다', async () => {
  await mount();
  await settle();
  await tap('Change styles');
  await tap('日本の曲');
  await act(async () => r.root.findByType(Modal).props.onRequestClose());
  expect(useSongKindsStore.getState().chosen).toBeNull();
  await tap('Change styles');
  const chip = button('日本の曲').pop()!;
  expect(chip.props.accessibilityState).toEqual({selected: false});
});

it('오는 동안은 빈 카드를, 곡이 없거나 실패하면 아무것도 안 보인다', async () => {
  ask.mockReturnValue(new Promise(() => {}));
  await mount();
  expect(texts()).toContain('Songs you may know');
  expect(r.root.findAllByType(SingNowCard)).toHaveLength(0);
  act(() => r.unmount());
  ask.mockResolvedValue([]);
  await mount();
  await settle();
  expect(r.toJSON()).toBeNull();
});

it('못 받았던 대표곡은 당겨서 새로고침하면 다시 받는다', async () => {
  ask.mockRejectedValueOnce(new Error('offline'));
  await mount();
  await settle();
  expect(r.toJSON()).toBeNull();
  await act(async () => r.update(ui(true)));
  await settle();
  expect(r.root.findByType(FlatList).props.data).toHaveLength(20);
});
