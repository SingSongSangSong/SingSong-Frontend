jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('../src/api/keepList-api', () => ({getPublicKeepLists: jest.fn()}));
jest.mock('../src/hooks/useKeep', () => ({
  __esModule: true,
  default: () => ({
    lists: [],
    selectedId: null,
    keepList: [],
    isLengthZero: false,
    isFetchingKeep: false,
    filters: [],
  }),
}));
jest.mock('../src/components', () => ({
  AddTextButton: () => null,
  KeepSongsV2List: () => null,
}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  showToast: jest.fn(),
}));
jest.mock('../src/utils/keepSlots', () => ({
  fullSlots: jest.fn(),
  slotsFromError: jest.fn(),
}));
jest.mock('../src/components/module/keep/KeepListChips', () => ({
  KeepListChips: () => null,
}));
jest.mock('../src/components/module/keep/SungSongs', () => ({
  SungSongs: 'SungSongs',
}));
jest.mock('../src/components/module/keep/KeepListRecommend', () => ({
  KeepListRecommend: () => null,
}));
jest.mock('../src/components/message/EmptyState', () => ({
  EmptyState: () => null,
}));
jest.mock('../src/components/message/KeepListNameSheet', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('../src/assets/svg/arrowBottom.svg', () => 'Svg');
jest.mock('../src/assets/svg/CheckFilled2.svg', () => 'Svg');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'View',
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {getPublicKeepLists} from '../src/api/keepList-api';
import {PublicKeepListCard} from '../src/components/card/PublicKeepListCard';
import {PublicKeepListBrowse} from '../src/components/module/keep/PublicKeepListBrowse';

jest.setTimeout(30000);
// react-query는 setTimeout으로 알린다
const flush = () =>
  act(async () => {
    await new Promise(res => setTimeout(() => res(null), 10));
  });
const mockGet = getPublicKeepLists as jest.Mock;

const item = (id: number, over = {}) => ({
  keepListId: id,
  name: `리스트${id}`,
  nickname: '노래왕',
  memberId: 9,
  songCount: 12,
  likes: 3,
  liked: false,
  covers: ['http://a/1.jpg', 'http://a/2.jpg'],
  ...over,
});

const clients: QueryClient[] = [];
const renderers: TestRenderer.ReactTestRenderer[] = [];
const newClient = () => {
  const c = new QueryClient({
    defaultOptions: {queries: {retry: false, gcTime: 0}},
  });
  clients.push(c);
  return c;
};
afterEach(() => {
  renderers.splice(0).forEach(r => act(() => r.unmount()));
  clients.splice(0).forEach(c => c.clear());
});

const render = async (onPress = jest.fn()) => {
  const client = newClient();
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <PublicKeepListBrowse onPress={onPress} />
      </QueryClientProvider>,
    );
  });
  renderers.push(r);
  await flush();
  return r;
};
const text = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');

beforeEach(() => mockGet.mockReset());

it('shows cards with by nickname, counts, and navigates by keepListId', async () => {
  mockGet.mockResolvedValue({lists: [item(5)], nextOffset: null});
  const onPress = jest.fn();
  const r = await render(onPress);
  expect(mockGet).toHaveBeenCalledWith('similar', 0);
  expect(text(r)).toContain('by 노래왕');
  expect(text(r)).toContain('12곡 ♥3');
  const card = r.root.findByProps({accessibilityLabel: '리스트5, by 노래왕'});
  await act(async () => card.props.onPress());
  expect(onPress).toHaveBeenCalledWith(5);
});

it('changing sort refetches with the new sort', async () => {
  mockGet.mockResolvedValue({lists: [item(1)], nextOffset: null});
  const r = await render();
  await act(async () => {
    r.root.findByProps({testID: 'public-sort-popular'}).props.onPress();
  });
  await flush();
  expect(mockGet).toHaveBeenLastCalledWith('popular', 0);
});

it('empty list shows the empty message', async () => {
  mockGet.mockResolvedValue({lists: [], nextOffset: null});
  const r = await render();
  expect(text(r)).toContain('아직 공개된 보관함이 없어요');
});

it('loads the next page by nextOffset and dedupes by keepListId', async () => {
  mockGet
    .mockResolvedValueOnce({lists: [item(1), item(2)], nextOffset: 2})
    .mockResolvedValueOnce({lists: [item(2), item(3)], nextOffset: null});
  const r = await render();
  await act(async () => {
    r.root.findByProps({testID: 'public-list'}).props.onEndReached();
  });
  await flush();
  expect(mockGet).toHaveBeenLastCalledWith('similar', 2);
  const count = (id: number) =>
    r.root
      .findAllByType(PublicKeepListCard)
      .filter(n => n.props.title === `리스트${id}`).length;
  expect([count(1), count(2), count(3)]).toEqual([1, 1, 1]);
});

it('fetch error shows an error with retry, not the empty message', async () => {
  mockGet.mockRejectedValueOnce(new Error('boom'));
  const r = await render();
  expect(text(r)).toContain('불러오지 못했어요');
  expect(text(r)).not.toContain('아직 공개된 보관함이 없어요');
  mockGet.mockResolvedValue({lists: [item(4)], nextOffset: null});
  await act(async () =>
    r.root.findByProps({testID: 'public-retry'}).props.onPress(),
  );
  await flush();
  expect(mockGet).toHaveBeenCalledTimes(2);
  expect(text(r)).toContain('by 노래왕');
});

describe('KeepScreen tabs', () => {
  it('defaults to 내 보관함; 둘러보기 tab shows cards and card press pushes keepListId', async () => {
    mockGet.mockResolvedValue({lists: [item(7)], nextOffset: null});
    const KeepScreen = require('../src/screens/keep/KeepScreen').default;
    const push = jest.fn();
    const client = newClient();
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <QueryClientProvider client={client}>
          <KeepScreen navigation={{push, navigate: jest.fn(), setParams: jest.fn()}} />
        </QueryClientProvider>,
      );
    });
    renderers.push(r);
    expect(mockGet).not.toHaveBeenCalled();
    await act(async () =>
      r.root.findByProps({testID: 'keep-tab-browse'}).props.onPress(),
    );
    await flush();
    expect(text(r)).toContain('by 노래왕');
    await act(async () =>
      r.root
        .findByProps({accessibilityLabel: '리스트7, by 노래왕'})
        .props.onPress(),
    );
    expect(push).toHaveBeenCalledWith('_KeepPublicList', {keepListId: 7});
  });

  it('부른 노래 탭은 편집을 숨기고, 적기 버튼은 고르는 화면으로 간다', async () => {
    const KeepScreen = require('../src/screens/keep/KeepScreen').default;
    const push = jest.fn();
    const setParams = jest.fn();
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <QueryClientProvider client={newClient()}>
          <KeepScreen navigation={{push, navigate: jest.fn(), setParams}} />
        </QueryClientProvider>,
      );
    });
    renderers.push(r);
    expect(setParams).toHaveBeenLastCalledWith({hideEdit: false});
    await act(async () =>
      r.root.findByProps({testID: 'keep-tab-sung'}).props.onPress(),
    );
    expect(setParams).toHaveBeenLastCalledWith({hideEdit: true});
    const sung = r.root.findByType('SungSongs' as any).props;
    sung.onAdd();
    expect(push).toHaveBeenLastCalledWith('_KeepSungAddition');
    sung.onPressSong({songId: 5, songNumber: 9, songName: 'S', singerName: 'A'});
    expect(push).toHaveBeenLastCalledWith(
      '_KeepSongDetail',
      expect.objectContaining({songId: 5}),
    );
  });
});
