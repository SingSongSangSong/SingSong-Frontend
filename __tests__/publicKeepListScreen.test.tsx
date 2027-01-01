jest.mock('../src/api/keepList-api', () => ({
  getPublicKeepListSongs: jest.fn(),
  reportKeepList: jest.fn(),
  likeKeepList: jest.fn(),
}));
let mockGuest: boolean | null = false;
const mockGoLogin = jest.fn(async () => false);
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: mockGuest, goLogin: mockGoLogin}),
}));
jest.mock('../src/api/member-api', () => ({postBlacklist: jest.fn()}));
jest.mock('../src/utils/playlist', () => ({importPlaylist: jest.fn()}));
jest.mock('../src/utils/keepSlots', () => ({fullSlots: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/components/message/KeepSlotLimit', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/components/item/ExploreSongRow', () => ({
  ExploreSongRow: () => null,
}));

import React from 'react';
import {FlatList} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import PublicKeepListScreen from '../src/screens/keep/PublicKeepListScreen';
import {
  getPublicKeepListSongs,
  likeKeepList,
  reportKeepList,
} from '../src/api/keepList-api';
import {postBlacklist} from '../src/api/member-api';
import {importPlaylist} from '../src/utils/playlist';
import {fullSlots} from '../src/utils/keepSlots';
import {showToast} from '../src/utils/toast';

jest.setTimeout(30000);
const flush = () =>
  act(async () => {
    await new Promise(res => setTimeout(() => res(null), 10));
  });

const list = (over = {}) => ({
  keepListId: 5,
  name: '비 오는 날',
  nickname: '노래왕',
  memberId: 9,
  songCount: 2,
  likes: 3,
  liked: false,
  covers: [],
  ...over,
});
const song = (n: number) => ({songId: n, songName: `곡${n}`});
const mockGet = getPublicKeepListSongs as jest.Mock;

const clients: QueryClient[] = [];
const renderers: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  renderers.splice(0).forEach(r => act(() => r.unmount()));
  clients.splice(0).forEach(c => c.clear());
  mockGuest = false;
});
beforeEach(() => {
  jest.clearAllMocks();
  mockGet.mockResolvedValue({list: list(), songs: [song(1), song(2)]});
});

const render = async () => {
  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  clients.push(client);
  const navigation = {goBack: jest.fn(), push: jest.fn()};
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <PublicKeepListScreen
          {...({navigation, route: {params: {keepListId: 5}}} as any)}
        />
      </QueryClientProvider>,
    );
  });
  renderers.push(r);
  await flush();
  return {r, navigation, client};
};
const text = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const press = async (r: TestRenderer.ReactTestRenderer, id: string) => {
  await act(async () => r.root.findByProps({testID: id}).props.onPress());
  await flush();
};

it('shows name and by nickname', async () => {
  const {r} = await render();
  expect(text(r)).toContain('비 오는 날');
  expect(text(r)).toContain('by 노래왕');
});

it('통째로 담기 imports title and all song ids', async () => {
  (importPlaylist as jest.Mock).mockResolvedValue('ok');
  const {r} = await render();
  await press(r, 'public-import');
  expect(importPlaylist).toHaveBeenCalledWith('비 오는 날', [1, 2]);
  expect(showToast).toHaveBeenCalledWith('보관함에 담았어요');
});

it('full import with no slots info falls back to the toast', async () => {
  (importPlaylist as jest.Mock).mockResolvedValue('full');
  (fullSlots as jest.Mock).mockResolvedValue(null);
  const {r} = await render();
  await press(r, 'public-import');
  expect(showToast).toHaveBeenCalledWith('보관함 리스트가 가득 찼어요');
});

it('report sends trimmed reason, toasts, invalidates browse, goes back', async () => {
  (reportKeepList as jest.Mock).mockResolvedValue(undefined);
  const {r, navigation, client} = await render();
  const spy = jest.spyOn(client, 'invalidateQueries');
  await press(r, 'public-more');
  await press(r, 'public-report');
  await act(async () =>
    r.root
      .findByProps({testID: 'public-report-input'})
      .props.onChangeText('  욕설  '),
  );
  await press(r, 'public-report-submit');
  expect(reportKeepList).toHaveBeenCalledWith(5, '욕설');
  expect(showToast).toHaveBeenCalledWith('신고했어요');
  expect(spy).toHaveBeenCalledWith({queryKey: ['publicKeepLists']});
  expect(spy).toHaveBeenCalledWith({queryKey: ['keepListRecommend']});
  expect(navigation.goBack).toHaveBeenCalled();
});

it('hide uses the blacklist API on the owner then goes back', async () => {
  (postBlacklist as jest.Mock).mockResolvedValue({});
  const {r, navigation, client} = await render();
  const spy = jest.spyOn(client, 'invalidateQueries');
  await press(r, 'public-more');
  await press(r, 'public-hide');
  expect(postBlacklist).toHaveBeenCalledWith(9);
  expect(showToast).toHaveBeenCalledWith('이 사람의 보관함을 숨겼어요');
  expect(spy).toHaveBeenCalledWith({queryKey: ['publicKeepLists']});
  expect(navigation.goBack).toHaveBeenCalled();
});

it('failing report and failing hide toast the retry copy and stay', async () => {
  (reportKeepList as jest.Mock).mockRejectedValueOnce(new Error('x'));
  (postBlacklist as jest.Mock).mockRejectedValueOnce(new Error('x'));
  const {r, navigation} = await render();
  await press(r, 'public-more');
  await press(r, 'public-hide');
  expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
  await press(r, 'public-report');
  await press(r, 'public-report-submit');
  expect(showToast).toHaveBeenCalledTimes(2);
  expect(navigation.goBack).not.toHaveBeenCalled();
});

it('failed import toasts the retry copy; list keeps taps while keyboard is up', async () => {
  (importPlaylist as jest.Mock).mockRejectedValueOnce(new Error('x'));
  const {r} = await render();
  expect(r.root.findByType(FlatList).props.keyboardShouldPersistTaps).toBe(
    'handled',
  );
  await press(r, 'public-import');
  expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
});

it('successful like also invalidates this screen query', async () => {
  (likeKeepList as jest.Mock).mockResolvedValue(undefined);
  const {r, client} = await render();
  const spy = jest.spyOn(client, 'invalidateQueries');
  await press(r, 'public-like');
  expect(spy).toHaveBeenCalledWith({queryKey: ['publicKeepList', 5]});
});

it.each([true, null])(
  'isGuest=%s has no report menu but can hide; like needs a login',
  async g => {
  mockGuest = g;
  const {r} = await render();
  await press(r, 'public-more');
  expect(r.root.findAllByProps({testID: 'public-report'})).toHaveLength(0);
  expect(r.root.findAllByProps({testID: 'public-hide'}).length).toBeGreaterThan(
    0,
  );
  await press(r, 'public-like');
  expect(likeKeepList).not.toHaveBeenCalled();
  expect(mockGoLogin).toHaveBeenCalledTimes(g ? 1 : 0);
  },
);

it('로그인하면 좋아요가 이어지고, 이미 누른 좋아요면 끄지 않는다', async () => {
  mockGuest = true;
  mockGoLogin.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
  const {r} = await render();
  await press(r, 'public-like');
  expect(likeKeepList).toHaveBeenCalledTimes(1);

  (likeKeepList as jest.Mock).mockClear();
  const other = await render();
  const before = await mockGet.mock.results[0].value;
  mockGet.mockResolvedValueOnce({
    ...before,
    list: {...before.list, liked: true},
  });
  await press(other.r, 'public-like');
  expect(likeKeepList).not.toHaveBeenCalled();
});

it('like flips optimistically and reverts on error', async () => {
  (likeKeepList as jest.Mock).mockRejectedValueOnce(new Error('x'));
  const {r} = await render();
  await press(r, 'public-like');
  expect(likeKeepList).toHaveBeenCalledWith(5);
  expect(text(r)).toContain('♥ 3');
  expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
  (likeKeepList as jest.Mock).mockResolvedValueOnce(undefined);
  await press(r, 'public-like');
  expect(text(r)).toContain('♥ 4');
});

it('404 toasts 볼 수 없는 보관함이에요 and goes back; other errors do not', async () => {
  mockGet.mockRejectedValueOnce({response: {status: 404}});
  const spy = jest.spyOn(QueryClient.prototype, 'invalidateQueries');
  const a = await render();
  expect(spy).toHaveBeenCalledWith({queryKey: ['publicKeepLists']});
  expect(spy).toHaveBeenCalledWith({queryKey: ['keepListRecommend']});
  spy.mockRestore();
  expect(showToast).toHaveBeenCalledWith('볼 수 없는 보관함이에요');
  expect(a.navigation.goBack).toHaveBeenCalled();

  jest.clearAllMocks();
  mockGet.mockRejectedValueOnce({response: {status: 500}});
  const b = await render();
  expect(showToast).not.toHaveBeenCalledWith('볼 수 없는 보관함이에요');
  expect(b.navigation.goBack).not.toHaveBeenCalled();
  expect(text(b.r)).toContain('불러오지 못했어요');
});
