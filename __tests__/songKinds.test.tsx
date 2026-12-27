jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {getItem: jest.fn(), setItem: jest.fn()},
}));
jest.mock('../src/api/song-api', () => ({getStarterSongs: jest.fn()}));

import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import TestRenderer, {act} from 'react-test-renderer';
import {getStarterSongs} from '../src/api/song-api';
import {defaultKinds, SONG_KINDS, SongKind} from '../src/constants/songKinds';
import useStarterSongs from '../src/hooks/useStarterSongs';
import {applyLang, Lang} from '../src/i18n';
import {useLangStore} from '../src/store/useLangStore';
import {
  SONG_KINDS_KEY,
  useSongKinds,
  useSongKindsStore,
} from '../src/store/useSongKindsStore';

const storage = AsyncStorage as unknown as {
  getItem: jest.Mock;
  setItem: jest.Mock;
};
const ask = getStarterSongs as jest.Mock;
const lang = (code: Lang) => {
  applyLang(code);
  useLangStore.setState({lang: code});
};
const flush = () =>
  act(async () => {
    await new Promise<void>(r => setTimeout(r, 20));
  });

let kinds: SongKind[];
let starter: ReturnType<typeof useStarterSongs>;
const seen: string[] = []; // 그릴 때마다 보인 곡
const Probe = ({enabled}: {enabled: boolean}) => {
  kinds = useSongKinds();
  starter = useStarterSongs(enabled);
  seen.push(starter.songs.map(s => s.songName).join());
  return null;
};
let client: QueryClient;
let root: TestRenderer.ReactTestRenderer | undefined;
const mount = (enabled = true) =>
  act(() => {
    root = TestRenderer.create(
      <QueryClientProvider client={client}>
        <Probe enabled={enabled} />
      </QueryClientProvider>,
    );
  });

beforeEach(() => {
  jest.clearAllMocks();
  storage.getItem.mockResolvedValue(null);
  storage.setItem.mockResolvedValue(undefined);
  ask.mockImplementation(async (of: SongKind[]) => [{songName: of.join('+')}]);
  client = new QueryClient();
  seen.length = 0;
  useSongKindsStore.setState({chosen: null});
  lang('en');
});
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  client.clear();
  lang('ko');
});

test('종류의 순서와 이름은 어느 언어에서나 같다', () => {
  expect(SONG_KINDS).toEqual([
    {key: 'kpop', label: 'K-pop'},
    {key: 'cpop', label: '中文歌'},
    {key: 'jpop', label: '日本の曲'},
    {key: 'pop', label: 'Pop'},
  ]);
});

test.each([
  ['ja', ['jpop', 'kpop']],
  ['zh', ['cpop', 'kpop']],
  ['zh-TW', ['cpop', 'kpop']],
  ['en', ['kpop', 'pop']],
  ['vi', ['kpop', 'pop']],
  ['th', ['kpop', 'pop']],
  ['id', ['kpop', 'pop']],
] as [Lang, SongKind[]][])('%s는 %s를 미리 고른다', (code, want) => {
  expect(defaultKinds(code)).toEqual(want);
});

test('고른 종류를 저장하고 다시 읽는다', async () => {
  await useSongKindsStore.getState().setKinds(['cpop', 'pop']);
  const [key, value] = storage.setItem.mock.calls[0];
  expect(key).toBe(SONG_KINDS_KEY);
  useSongKindsStore.setState({chosen: null});
  storage.getItem.mockResolvedValue(value);
  await useSongKindsStore.getState().init();
  expect(useSongKindsStore.getState().chosen).toEqual(['cpop', 'pop']);
});

test.each(['{', '["trot"]', '[]', '["kpop","trot"]', '"kpop"', 'null'])(
  '저장된 값이 %s이면 고른 적 없는 것으로 본다',
  async value => {
    storage.getItem.mockResolvedValue(value);
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await useSongKindsStore.getState().init();
    expect(useSongKindsStore.getState().chosen).toBeNull();
  },
);

test('저장하지 못해도 고른 종류로 보인다', async () => {
  storage.setItem.mockRejectedValue(new Error('disk'));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await useSongKindsStore.getState().setKinds(['jpop']);
  expect(useSongKindsStore.getState().chosen).toEqual(['jpop']);
});

test('언어를 바꾸면 고른 적 없을 때만 종류가 따라 바뀐다', async () => {
  lang('ja');
  mount();
  expect(kinds).toEqual(['jpop', 'kpop']);
  act(() => lang('zh'));
  expect(kinds).toEqual(['cpop', 'kpop']);
  await act(() => useSongKindsStore.getState().setKinds(['pop']));
  act(() => lang('ja'));
  expect(kinds).toEqual(['pop']);
  await flush();
});

test('종류를 바꾸면 새 종류의 곡만 보인다', async () => {
  mount();
  expect(starter).toMatchObject({songs: [], loading: true});
  await flush();
  expect(starter).toMatchObject({
    songs: [{songName: 'kpop+pop'}],
    loading: false,
  });
  seen.length = 0;
  await act(() => useSongKindsStore.getState().setKinds(['jpop']));
  await flush();
  expect(ask).toHaveBeenLastCalledWith(['jpop']);
  expect(starter.songs).toEqual([{songName: 'jpop'}]);
  expect(seen).not.toContain('kpop+pop');
});

test('못 받으면(옛 서버의 404) 빈 목록이고 다시 묻지 않는다', async () => {
  ask.mockRejectedValue(new Error('404'));
  mount();
  await flush();
  expect(starter).toMatchObject({songs: [], loading: false});
  expect(ask).toHaveBeenCalledTimes(1);
});

test('한국어이거나 꺼 두면 묻지 않는다', async () => {
  mount(false);
  await flush();
  lang('ko');
  mount();
  await flush();
  expect(ask).not.toHaveBeenCalled();
  expect(starter).toMatchObject({songs: [], loading: false});
});
