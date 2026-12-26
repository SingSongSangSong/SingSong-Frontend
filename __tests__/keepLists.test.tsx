import React from 'react';
import {StyleSheet} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import useKeep from '../src/hooks/useKeep';
import useKeepEdit from '../src/hooks/useKeepEdit';
import useKeepSongAddition from '../src/hooks/useKeepSongAddition';
import useKeepV2Store from '../src/store/useKeepV2Store';
import useKeepListsStore from '../src/store/useKeepListsStore';
import useKeepAdditionSongStore from '../src/store/useKeepAdditionSongStore';
import {
  addKeepListSongs,
  deleteKeepList,
  getKeepLists,
  getKeepListSongs,
  removeKeepListSongs,
} from '../src/api/keepList-api';

jest.mock('../src/api/member-api', () => ({putMarketingConsent: jest.fn()}));
jest.mock('../src/api/keep-api', () => ({
  getKeepV2: jest.fn(),
  deleteKeep: jest.fn(),
  postKeep: jest.fn(),
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(),
  createKeepList: jest.fn(),
  renameKeepList: jest.fn(),
  deleteKeepList: jest.fn(),
  getKeepListSongs: jest.fn(),
  addKeepListSongs: jest.fn(),
  removeKeepListSongs: jest.fn(),
}));
jest.mock('../src/utils', () => ({
  logRefresh: jest.fn(),
  logTrack: jest.fn(),
  logButtonClick: jest.fn(),
  showToast: jest.fn(),
}));
jest.mock('../src/components', () => ({
  AddTextButton: () => null,
  KeepSongsV2List: () => null,
}));
jest.mock('../src/navigations/rootNavigation', () => ({navigate: jest.fn()}));
jest.mock('../src/api/unknown-api', () => ({
  getUnknownSongs: jest.fn().mockResolvedValue([]),
}));
let mockGuest: boolean | null = false;
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: mockGuest, goLogin: jest.fn()}),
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
jest.mock('../src/assets/svg/arrowBottom.svg', () => 'Svg');
jest.mock('../src/assets/svg/CheckFilled2.svg', () => 'Svg');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'View',
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('react-native-toast-message', () => ({show: jest.fn()}));

const lists = [
  {
    keepListId: 1,
    name: '기본',
    songCount: 0,
    covers: [],
    isDefault: true,
    isPublic: false,
  },
  {
    keepListId: 2,
    name: '발라드',
    songCount: 0,
    covers: [],
    isDefault: false,
    isPublic: false,
  },
];
const page = {data: {songs: [], lastCursor: -1}};

let hook: any;
const Probe = ({use}: {use: () => any}) => {
  hook = use();
  return null;
};

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = async (use: () => any) => {
  const client = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  let r: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={client}>
        <Probe use={use} />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise<void>(res => setTimeout(res, 50));
  });
  mounted.push(r!);
};

afterEach(() => {
  act(() => mounted.splice(0).forEach(r => r.unmount()));
});

beforeEach(() => {
  jest.clearAllMocks();
  (getKeepLists as jest.Mock).mockResolvedValue(lists);
  (getKeepListSongs as jest.Mock).mockResolvedValue(page);
  useKeepV2Store.setState({
    keepList: [],
    isInitialized: false,
    lastCursor: -1,
    selectedFilter: 'recent',
  });
  useKeepListsStore.setState({lists: [], selectedId: 2, lastPicked: []});
  mockGuest = false;
});

it('loads the songs of the selected keep list', async () => {
  await mount(useKeep);
  expect(getKeepListSongs).toHaveBeenCalledWith(2, 'recent', -1, 20);
});

it('deleting the selected list falls back to the default one', async () => {
  await mount(useKeep);
  (getKeepLists as jest.Mock).mockResolvedValue([lists[0]]);
  await act(async () => {
    await hook.deleteList(2);
  });
  expect(deleteKeepList).toHaveBeenCalledWith(2);
  expect(hook.selectedId).toBe(1);
});

it('deleting songs removes them from the selected list', async () => {
  await mount(useKeepEdit);
  act(() => hook.handleInCircleButton(10));
  await act(async () => {
    hook.handleConfirmRemove();
  });
  expect(removeKeepListSongs).toHaveBeenCalledWith(2, [10]);
});

it('adding songs adds them to the selected list', async () => {
  useKeepAdditionSongStore.setState({keepAdditionSong: [{songId: 5}] as any});
  const navigation = {goBack: jest.fn()} as any;
  await mount(() => useKeepSongAddition({navigation}));
  await act(async () => {
    hook.handleOnPressComplete();
  });
  expect(addKeepListSongs).toHaveBeenCalledWith(2, [5]);
});

it('setLists drops deleted lists from lastPicked', () => {
  useKeepListsStore.setState({lastPicked: [1, 2, 9]});
  useKeepListsStore.getState().setLists(lists);
  expect(useKeepListsStore.getState().lastPicked).toEqual([1, 2]);
});

it('a failed song delete shows an error toast, not the success one', async () => {
  const Toast = require('react-native-toast-message');
  (removeKeepListSongs as jest.Mock).mockRejectedValueOnce(new Error('x'));
  await mount(useKeepEdit);
  act(() => hook.handleInCircleButton(10));
  await act(async () => {
    await hook.handleConfirmRemove();
  });
  expect(Toast.show).toHaveBeenCalledWith(
    expect.objectContaining({text1: '삭제하지 못했어요. 다시 시도해주세요.'}),
  );
});

describe('KeepScreen ⋯ button', () => {
  let screen: TestRenderer.ReactTestRenderer;
  const openMore = async (selectedId: number) => {
    useKeepListsStore.setState({selectedId});
    const KeepScreen = require('../src/screens/keep/KeepScreen').default;
    const client = new QueryClient({
      defaultOptions: {queries: {gcTime: Infinity, retry: false}},
    });
    let r: TestRenderer.ReactTestRenderer;
    await act(async () => {
      r = TestRenderer.create(
        <QueryClientProvider client={client}>
          <KeepScreen navigation={{push: jest.fn(), setParams: jest.fn()}} route={{}} />
        </QueryClientProvider>,
      );
    });
    await act(async () => {
      await new Promise<void>(res => setTimeout(res, 50));
    });
    mounted.push(r!);
    screen = r!;
    const text = () => JSON.stringify(r!.toJSON());
    expect(text()).not.toContain('이름 바꾸기');
    await act(async () =>
      r!.root.findByProps({testID: 'keeplist-more'}).props.onPress(),
    );
    return text();
  };

  it('⋯ 버튼을 누르면 선택된 보관함 메뉴가 열리고 이름 바꾸기가 보인다', async () => {
    const t = await openMore(2);
    expect(t).toContain('이름 바꾸기');
    expect(t).toContain('삭제');
  });

  it('빈 보관함 안내가 두 줄이 되어도 화면 끝에 붙지 않는다', async () => {
    await openMore(2);
    const text = screen.root.find(
      n =>
        (n.type as string) === 'Text' &&
        String(n.props.children).startsWith('정확한 추천을 할 수 있도록'),
    );
    const style = StyleSheet.flatten(text.props.style);
    expect(style.paddingLeft).toBeGreaterThanOrEqual(16);
    expect(style.textAlign).toBe('center');
  });

  it('기본 보관함이면 삭제는 보이지 않는다', async () => {
    const t = await openMore(1);
    expect(t).toContain('이름 바꾸기');
    expect(t).not.toContain('삭제');
  });

  it('메뉴 공개하기 → 공개로 바꾼다', async () => {
    const {renameKeepList} = require('../src/api/keepList-api');
    const t = await openMore(2);
    expect(t).toContain('공개하기');
    await act(async () =>
      screen.root.findByProps({testID: 'keep-menu-public'}).props.onPress(),
    );
    expect(renameKeepList).toHaveBeenCalledWith(2, undefined, true);
  });

  it.each([true, null])(
    'isGuest=%s + 비공개 보관함이면 공개하기가 없다',
    async g => {
      mockGuest = g;
      await openMore(2);
      expect(
        screen.root.findAllByProps({testID: 'keep-menu-public'}),
      ).toHaveLength(0);
    },
  );

  it('게스트 + 공개 보관함이면 비공개로는 보인다', async () => {
    mockGuest = true;
    (getKeepLists as jest.Mock).mockResolvedValue([
      lists[0],
      {...lists[1], isPublic: true},
    ]);
    const t = await openMore(2);
    expect(t).toContain('비공개로');
  });

  it('공개 중이면 비공개로 바꾼다', async () => {
    const {renameKeepList} = require('../src/api/keepList-api');
    (getKeepLists as jest.Mock).mockResolvedValue([
      lists[0],
      {...lists[1], isPublic: true},
    ]);
    const t = await openMore(2);
    expect(t).toContain('비공개로');
    await act(async () =>
      screen.root.findByProps({testID: 'keep-menu-public'}).props.onPress(),
    );
    expect(renameKeepList).toHaveBeenCalledWith(2, undefined, false);
  });

  it('공개 변경이 실패하면 토스트를 띄운다', async () => {
    const {showToast} = require('../src/utils');
    const {renameKeepList} = require('../src/api/keepList-api');
    renameKeepList.mockRejectedValueOnce(new Error('403'));
    await openMore(2);
    await act(async () => {
      screen.root.findByProps({testID: 'keep-menu-public'}).props.onPress();
      await new Promise<void>(res => setTimeout(res, 20));
    });
    expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
  });
});

it('createList passes the public flag', async () => {
  const {createKeepList} = require('../src/api/keepList-api');
  createKeepList.mockResolvedValue({keepListId: 9});
  await mount(useKeep);
  await act(async () => {
    await hook.createList('회식', true);
  });
  expect(createKeepList).toHaveBeenCalledWith('회식', true);
});

it('setPublic patches only isPublic and refreshes the lists', async () => {
  const {renameKeepList} = require('../src/api/keepList-api');
  await mount(useKeep);
  (getKeepLists as jest.Mock).mockClear();
  await act(async () => {
    await hook.setPublic(2, true);
  });
  expect(renameKeepList).toHaveBeenCalledWith(2, undefined, true);
  expect(getKeepLists).toHaveBeenCalled();
});

it('a failed setPublic still refreshes the lists and rejects', async () => {
  const {renameKeepList} = require('../src/api/keepList-api');
  renameKeepList.mockRejectedValueOnce(new Error('403'));
  await mount(useKeep);
  (getKeepLists as jest.Mock).mockClear();
  await act(async () => {
    await expect(hook.setPublic(2, true)).rejects.toThrow('403');
  });
  expect(getKeepLists).toHaveBeenCalled();
});
