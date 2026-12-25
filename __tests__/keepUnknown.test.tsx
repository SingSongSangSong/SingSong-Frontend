jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepListRecommend: jest.fn(),
  addKeepListSongs: jest.fn(),
}));
jest.mock('../src/api/unknown-api', () => ({
  getUnknownSongs: jest.fn(),
  deleteUnknown: jest.fn(),
}));
jest.mock('../src/utils/keepActions', () => ({
  refreshKeepStore: jest.fn().mockResolvedValue(undefined),
  addKeep: jest.fn(),
  removeKeep: jest.fn(),
}));
jest.mock('../src/utils/reminder', () => ({onKeepChanged: jest.fn()}));
jest.mock('../src/hooks/useSing', () => ({
  __esModule: true,
  default: () => ({sung: false, toggle: jest.fn()}),
}));
jest.mock('../src/hooks/useUnknown', () => ({
  __esModule: true,
  default: () => ({unknown: false, toggle: jest.fn()}),
}));
jest.mock('../src/assets/svg/whiteLogo.svg', () => 'Logo');
jest.mock('../src/api/queryClient', () => ({
  __esModule: true,
  default: {invalidateQueries: jest.fn()},
}));
let mockGuest: boolean | null = false;
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: mockGuest, goLogin: jest.fn()}),
}));

import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import {KeepListRecommend} from '../src/components/module/keep/KeepListRecommend';
import {UnknownChip} from '../src/components/module/keep/UnknownChip';
import UnknownSongsScreen from '../src/screens/keep/UnknownSongsScreen';
import {addKeepListSongs, getKeepListRecommend} from '../src/api/keepList-api';
import {deleteUnknown, getUnknownSongs} from '../src/api/unknown-api';
import queryClient from '../src/api/queryClient';
import {refreshKeepStore} from '../src/utils/keepActions';
import {onKeepChanged} from '../src/utils/reminder';

const song = (id: number) => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  isSungToday: false,
  isKeep: false,
});

const mount = async (el: React.ReactElement) => {
  const client = new QueryClient({
    defaultOptions: {queries: {retry: false, gcTime: Infinity}},
  });
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>{el}</QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  }); // 쿼리가 끝나고 다시 그려질 때까지
  return r!;
};
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const byLabel = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll(
    n => n.props.accessibilityLabel === label && typeof n.type !== 'string',
  );

beforeEach(() => {
  mockGuest = false;
  (getKeepListRecommend as jest.Mock).mockResolvedValue({
    songs: [song(1)],
    playlists: [],
  });
});
afterEach(() => jest.clearAllMocks());

describe('+ 담기', () => {
  test('성공하면 ✓ 담았어요로 바뀌고 보관함을 새로 읽는다', async () => {
    (addKeepListSongs as jest.Mock).mockResolvedValue(undefined);
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    expect(texts(r)).toContain('+ 담기');
    await act(async () => {
      byLabel(r, '노래1 담기')[0].props.onPress();
    });
    expect(addKeepListSongs).toHaveBeenCalledWith(7, [1]);
    expect(texts(r)).toContain('✓ 담았어요');
    expect(refreshKeepStore).toHaveBeenCalled();
    expect(onKeepChanged).toHaveBeenCalledWith(true);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['keepLists'],
    });
  });

  test('실패하면 토스트를 띄우고 그대로 둔다', async () => {
    (addKeepListSongs as jest.Mock).mockRejectedValue(new Error('x'));
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    await act(async () => {
      byLabel(r, '노래1 담기')[0].props.onPress();
    });
    expect(Toast.show).toHaveBeenCalled();
    expect(texts(r)).toContain('+ 담기');
    expect(texts(r)).not.toContain('✓ 담았어요');
  });
});

describe('어울리는 곡 10곡씩', () => {
  const many = (n: number) => Array.from({length: n}, (_, i) => song(i + 1));
  const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
    const t = r.root.find(
      n => n.props.onPressAction !== undefined && n.props.actionLabel === label,
    );
    await act(async () => {
      t.props.onPressAction();
    });
  };
  test('10곡씩 보여주고 다른 곡 보기로 넘기며 끝에서 처음으로 돈다', async () => {
    (getKeepListRecommend as jest.Mock).mockResolvedValue({
      songs: many(20),
      playlists: [],
    });
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    expect(texts(r)).toContain('노래10');
    expect(texts(r)).not.toContain('노래11');
    await press(r, '다른 곡 보기');
    expect(texts(r)).toContain('노래11');
    expect(texts(r)).toContain('노래20');
    expect(texts(r)).not.toContain('노래10|');
    await press(r, '다른 곡 보기');
    expect(texts(r)).toContain('노래1|');
    expect(texts(r)).not.toContain('노래11');
  });
  test('10곡 이하면 다른 곡 보기가 없다', async () => {
    (getKeepListRecommend as jest.Mock).mockResolvedValue({
      songs: many(8),
      playlists: [],
    });
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    expect(texts(r)).toContain('노래8');
    expect(texts(r)).not.toContain('다른 곡 보기');
  });
});

describe('보관함을 바꾸면', () => {
  const many = (n: number) => Array.from({length: n}, (_, i) => song(i + 1));
  test('key로 다시 만들어 담은 표시가 남지 않는다', async () => {
    (getKeepListRecommend as jest.Mock).mockResolvedValue({
      songs: [song(1)],
      playlists: [],
    });
    (addKeepListSongs as jest.Mock).mockResolvedValue(undefined);
    const client = new QueryClient({
      defaultOptions: {queries: {retry: false, gcTime: Infinity}},
    });
    const el = (id: number) => (
      <QueryClientProvider client={client}>
        <KeepListRecommend
          key={id}
          keepListId={id}
          onPressSong={jest.fn()}
          onPressPlaylist={jest.fn()}
        />
      </QueryClientProvider>
    );
    const wait = () =>
      act(async () => {
        await new Promise<void>(res => setTimeout(res, 20));
      });
    let r: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(el(7));
    });
    await wait();
    await act(async () => {
      byLabel(r!, '노래1 담기')[0].props.onPress();
    });
    expect(texts(r!)).toContain('✓ 담았어요');
    await act(async () => r!.update(el(8)));
    await wait();
    expect(texts(r!)).toContain('+ 담기');
    expect(texts(r!)).not.toContain('✓ 담았어요');
  });
  test('2쪽에서 곡이 적은 목록으로 바뀌어도 빈 쪽이 되지 않는다', async () => {
    (getKeepListRecommend as jest.Mock).mockImplementation((id: number) =>
      Promise.resolve({songs: id === 7 ? many(20) : many(5), playlists: []}),
    );
    const client = new QueryClient({
      defaultOptions: {queries: {retry: false, gcTime: Infinity}},
    });
    const el = (id: number) => (
      <QueryClientProvider client={client}>
        <KeepListRecommend
          keepListId={id}
          onPressSong={jest.fn()}
          onPressPlaylist={jest.fn()}
        />
      </QueryClientProvider>
    );
    const wait = () =>
      act(async () => {
        await new Promise<void>(res => setTimeout(res, 20));
      });
    let r: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(el(7));
    });
    await wait();
    await act(async () => {
      r!.root
        .find(n => n.props.actionLabel === '다른 곡 보기')
        .props.onPressAction();
    });
    expect(texts(r!)).toContain('노래11');
    await act(async () => r!.update(el(8)));
    await wait();
    expect(texts(r!)).toContain('노래1|');
  });
});

describe('비슷한 플리', () => {
  const pls = [
    {kind: 'weekly', id: 3, title: '12월 3주 플리', songCount: 20, covers: []},
    {
      kind: 'user',
      id: 9,
      title: '새벽 발라드',
      nickname: '민수',
      songCount: 5,
      covers: [],
    },
  ];
  test('weekly와 user 카드를 보여주고 누르면 각각 넘긴다', async () => {
    (getKeepListRecommend as jest.Mock).mockResolvedValue({
      songs: [song(1)],
      playlists: pls,
    });
    const onPressPlaylist = jest.fn();
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={onPressPlaylist}
      />,
    );
    expect(texts(r)).toContain('비슷한 플리');
    await act(async () => {
      byLabel(r, '12월 3주 플리, 이번 주 플리')[0].props.onPress();
    });
    expect(onPressPlaylist).toHaveBeenLastCalledWith(pls[0]);
    await act(async () => {
      byLabel(r, '새벽 발라드, by 민수')[0].props.onPress();
    });
    expect(onPressPlaylist).toHaveBeenLastCalledWith(pls[1]);
  });
  test('비면 섹션을 숨긴다', async () => {
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    expect(texts(r)).not.toContain('비슷한 플리');
  });
  test('다른 곡 보기로 쪽이 바뀌어도 플리 카드는 그대로다', async () => {
    (getKeepListRecommend as jest.Mock).mockResolvedValue({
      songs: Array.from({length: 20}, (_, i) => song(i + 1)),
      playlists: pls,
    });
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    await act(async () => {
      r.root
        .find(n => n.props.actionLabel === '다른 곡 보기')
        .props.onPressAction();
    });
    expect(byLabel(r, '새벽 발라드, by 민수').length).toBeGreaterThan(0);
  });
});

describe('다른 보관함에 있는 곡', () => {
  test('isKeep이어도 + 담기가 보이고 담을 수 있다', async () => {
    (getKeepListRecommend as jest.Mock).mockResolvedValue({
      songs: [{...song(1), isKeep: true}],
      playlists: [],
    });
    (addKeepListSongs as jest.Mock).mockResolvedValue(undefined);
    const r = await mount(
      <KeepListRecommend
        keepListId={7}
        onPressSong={jest.fn()}
        onPressPlaylist={jest.fn()}
      />,
    );
    expect(texts(r)).toContain('+ 담기');
    await act(async () => {
      byLabel(r, '노래1 담기')[0].props.onPress();
    });
    expect(addKeepListSongs).toHaveBeenCalledWith(7, [1]);
  });
});

describe('몰라요 N 칩', () => {
  test('개수가 있으면 보인다', async () => {
    (getUnknownSongs as jest.Mock).mockResolvedValue([song(1), song(2)]);
    const r = await mount(<UnknownChip onPress={jest.fn()} />);
    expect(texts(r)).toBe('몰라요 2');
  });
  test('0이면 숨긴다', async () => {
    (getUnknownSongs as jest.Mock).mockResolvedValue([]);
    const r = await mount(<UnknownChip onPress={jest.fn()} />);
    expect(texts(r)).toBe('');
  });
  test('게스트면 숨기고 부르지도 않는다', async () => {
    mockGuest = true;
    (getUnknownSongs as jest.Mock).mockResolvedValue([song(1)]);
    const r = await mount(<UnknownChip onPress={jest.fn()} />);
    expect(texts(r)).toBe('');
    expect(getUnknownSongs).not.toHaveBeenCalled();
  });
});

describe('UnknownSongsScreen', () => {
  test('알아요를 누르면 지우고 목록에서 빠진다', async () => {
    (getUnknownSongs as jest.Mock)
      .mockResolvedValueOnce([song(1), song(2)])
      .mockResolvedValue([song(2)]);
    (deleteUnknown as jest.Mock).mockResolvedValue(undefined);
    const nav = {push: jest.fn()};
    const r = await mount(
      <UnknownSongsScreen {...({navigation: nav} as any)} />,
    );
    expect(texts(r)).toContain('노래1');
    await act(async () => {
      byLabel(r, '노래1 알아요')[0].props.onPress();
      await new Promise<void>(res => setTimeout(res, 20));
    });
    expect(deleteUnknown).toHaveBeenCalledWith(1);
    for (const k of ['pick', 'singNow']) {
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: [k],
      });
    }
    expect(texts(r)).not.toContain('노래1');
    expect(texts(r)).toContain('노래2');
  });
});
