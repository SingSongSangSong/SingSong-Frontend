import React from 'react';
jest.mock('../src/api/game-api', () => ({getWeeklyPlaylist: jest.fn()}));
jest.mock('../src/api/keepList-api', () => ({
  createKeepList: jest.fn(),
  addKeepListSongs: jest.fn(),
  deleteKeepList: jest.fn(),
}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/utils/reminder', () => ({onKeepChanged: jest.fn()}));
const mockGuest: {current: {isGuest: boolean | null; goLogin: jest.Mock}} = {
  current: {isGuest: false, goLogin: jest.fn()},
};
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => mockGuest.current,
}));

jest.setTimeout(30000);

import {Share} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import PlaylistScreen from '../src/screens/playground/PlaylistScreen';
import {getWeeklyPlaylist} from '../src/api/game-api';
import {
  addKeepListSongs,
  createKeepList,
  deleteKeepList,
} from '../src/api/keepList-api';
import {showToast} from '../src/utils/toast';
import {onKeepChanged} from '../src/utils/reminder';
import {playlistShareText} from '../src/utils/game';
import {STORE_LINK} from '../src/constants';

const song = (n: number) => ({
  songId: n,
  title: `곡${n}`,
  artist: `가수${n}`,
  album: '',
  songNumber: 100 + n,
});
const detail = {
  playlistId: 7,
  title: '비 오는 날',
  description: '창밖 보며 부르기',
  publishOn: '2026-12-21',
  songs: [song(1), song(2)],
};

const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

const mounted: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  mounted.splice(0).forEach(r => act(() => r.unmount()));
});

const render = async () => {
  const qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <PlaylistScreen
          {...({
            navigation: {push: jest.fn()},
            route: {name: '_PlaygroundPlaylist', params: {playlistId: 7}},
          } as any)}
        />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 0));
  });
  mounted.push(r);
  return r;
};
const btn = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll(
    x => x.props.accessibilityLabel === label && x.props.onPress,
  )[0];
const tap = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  await act(async () => {
    await btn(r, label).props.onPress();
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGuest.current = {isGuest: false, goLogin: jest.fn()};
  (getWeeklyPlaylist as jest.Mock).mockResolvedValue(detail);
  (createKeepList as jest.Mock).mockResolvedValue({keepListId: 55});
  (addKeepListSongs as jest.Mock).mockResolvedValue(undefined);
  (deleteKeepList as jest.Mock).mockResolvedValue(undefined);
});

it('shows the playlist and its songs in order with TJ numbers', async () => {
  const r = await render();
  const t = texts(r);
  expect(getWeeklyPlaylist).toHaveBeenCalledWith(7);
  expect(t).toContain('비 오는 날');
  expect(t).toContain('창밖 보며 부르기');
  expect(t.indexOf('곡1')).toBeLessThan(t.indexOf('곡2'));
  expect(t).toContain('TJ 101');
});

it('saves the playlist as a new keep list once', async () => {
  const r = await render();
  const press = btn(r, '내 보관함에 담기').props.onPress;
  await act(async () => {
    await Promise.all([press(), press()]);
  });
  expect(createKeepList).toHaveBeenCalledTimes(1);
  expect(createKeepList).toHaveBeenCalledWith('비 오는 날');
  expect(addKeepListSongs).toHaveBeenCalledWith(55, [1, 2]);
  expect(onKeepChanged).toHaveBeenCalledWith(true);
  expect(texts(r)).toContain('담았어요');
  const done = r.root.findAll(
    x => x.props.accessibilityLabel === '담았어요',
  )[0];
  expect(done.props.accessibilityState).toEqual({disabled: true});
});

it('says the keep lists are full on the limit error', async () => {
  (createKeepList as jest.Mock).mockRejectedValue({
    response: {status: 400, data: {message: 'error - keep list limit reached'}},
  });
  const r = await render();
  await tap(r, '내 보관함에 담기');
  expect(showToast).toHaveBeenCalledWith('보관함 리스트가 가득 찼어요');
  expect(texts(r)).toContain('내 보관함에 담기');
});

it('removes the new list when adding songs fails', async () => {
  (addKeepListSongs as jest.Mock).mockRejectedValue(new Error('x'));
  const r = await render();
  await tap(r, '내 보관함에 담기');
  expect(deleteKeepList).toHaveBeenCalledWith(55);
  expect(showToast).toHaveBeenCalledWith('담지 못했어요');
  expect(onKeepChanged).not.toHaveBeenCalled();
  expect(texts(r)).toContain('내 보관함에 담기');
});

it('sends a guest to login instead of saving', async () => {
  const goLogin = jest.fn();
  mockGuest.current = {isGuest: true, goLogin};
  const r = await render();
  await tap(r, '내 보관함에 담기');
  expect(goLogin).toHaveBeenCalled();
  expect(createKeepList).not.toHaveBeenCalled();
});

it('does nothing while guest state is unknown', async () => {
  mockGuest.current = {isGuest: null, goLogin: jest.fn()};
  const r = await render();
  await tap(r, '내 보관함에 담기');
  expect(createKeepList).not.toHaveBeenCalled();
  expect(mockGuest.current.goLogin).not.toHaveBeenCalled();
});

it('shares the playlist as text', async () => {
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({action: 'x'} as any);
  const r = await render();
  await tap(r, '공유');
  expect(share).toHaveBeenCalledWith({
    message: playlistShareText(detail.title, detail.songs),
  });
});

it('says so when the playlist cannot load', async () => {
  (getWeeklyPlaylist as jest.Mock).mockRejectedValue({response: {status: 404}});
  const r = await render();
  expect(texts(r)).toContain('플리를 불러오지 못했어요');
});

it('share text lists the first five songs and the store link', () => {
  const t = playlistShareText('비 오는 날', [1, 2, 3, 4, 5, 6].map(song));
  expect(t.split('\n')).toEqual([
    '🎤 비 오는 날',
    '곡1 – 가수1 (TJ 101)',
    '곡2 – 가수2 (TJ 102)',
    '곡3 – 가수3 (TJ 103)',
    '곡4 – 가수4 (TJ 104)',
    '곡5 – 가수5 (TJ 105)',
    STORE_LINK,
  ]);
});
