jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('../src/api/sung-api', () => ({
  getSungSongs: jest.fn(),
  postSungSongs: jest.fn(),
  deleteSungSong: jest.fn(),
  putMyKey: jest.fn(),
}));
jest.mock('../src/api/keepList-api', () => ({
  getKeepLists: jest.fn(),
  getKeepListSongs: jest.fn(),
}));
jest.mock('../src/api/search-api', () => ({getSearch: jest.fn()}));
jest.mock('../src/assets/svg/singsong.svg', () => 'Svg');
jest.mock('../src/assets/svg/sangsong.svg', () => 'Svg');
jest.mock('../src/assets/svg/checkCircle.svg', () => 'Svg');
jest.mock('../src/assets/svg/delete.svg', () => 'Svg');
jest.mock('../src/assets/svg/plusCircle.svg', () => 'Svg');
jest.mock('../src/components/module/keep/SearchInputForKeepSong', () => ({
  SearchInputForKeepSong: 'SearchInput',
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

import React from 'react';
import {Alert} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClientProvider} from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import queryClient from '../src/api/queryClient';
import {SungSongs} from '../src/components/module/keep/SungSongs';
import {MyKeyButton} from '../src/components/module/MyKeyButton';
import SungAdditionScreen from '../src/screens/keep/SungAdditionScreen';
import {
  deleteSungSong,
  getSungSongs,
  postSungSongs,
  putMyKey,
} from '../src/api/sung-api';
import {getKeepLists, getKeepListSongs} from '../src/api/keepList-api';
import {getSearch} from '../src/api/search-api';
import {groupByDay, keyLabel} from '../src/utils/sung';

const song = (id: number) => ({
  songId: id,
  songNumber: 1000 + id,
  songName: `노래${id}`,
  singerName: `가수${id}`,
  album: '',
  isMr: false,
  isKeep: false,
  isSungToday: false,
});
const sung = (sungId: number, id: number, sungOn: string, myKey?: number) => ({
  ...song(id),
  sungId,
  sungOn,
  myKey: myKey ?? null,
});

let mounted: TestRenderer.ReactTestRenderer[] = [];
const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
const mount = async (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={queryClient}>{el}</QueryClientProvider>,
    );
  });
  mounted.push(r);
  await flush();
  return r;
};
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  await act(async () => {
    r.root
      .findAll(n => n.props.accessibilityLabel === label && n.props.onPress)[0]
      .props.onPress();
  });
  await flush();
};
const has = (r: TestRenderer.ReactTestRenderer, label: string) =>
  r.root.findAll(n => n.props.accessibilityLabel === label).length > 0;

afterEach(() => {
  act(() => mounted.forEach(r => r.unmount()));
  mounted = [];
  queryClient.clear();
  jest.clearAllMocks();
});

test('키는 원키·+·-로 보인다', () => {
  expect([0, 2, -2].map(keyLabel)).toEqual(['원키', '+2', '-2']);
});

test('날짜별로 묶고 지난해는 연도를 붙인다', () => {
  const groups = groupByDay(
    [
      sung(4, 1, '2026-01-02'),
      sung(3, 2, '2026-01-02'),
      sung(2, 1, '2025-12-31'),
    ],
    new Date(2026, 0, 3),
  );
  expect(groups.map(g => [g.title, g.data.length])).toEqual([
    ['1월 2일', 2],
    ['2025년 12월 31일', 1],
  ]);
});

const YEAR = new Date().getFullYear(); // 올해 기록은 연도를 빼고 적는다

describe('부른 노래 탭', () => {
  const props = {onPressSong: jest.fn(), onAdd: jest.fn()};

  test('기록과 키를 보여주고 곡을 누르면 연다', async () => {
    (getSungSongs as jest.Mock).mockResolvedValue([
      sung(2, 1, '2026-12-25', -2),
      sung(1, 2, '2026-12-25'),
    ]);
    const r = await mount(<SungSongs {...props} />);
    expect(texts(r)).toMatch(/12월 25일 · 2곡/);
    expect(texts(r)).toContain('키 -2');
    expect(texts(r)).toContain('키 적기');
    await press(r, '노래1 상세 보기');
    expect(props.onPressSong).toHaveBeenCalledWith(
      expect.objectContaining({songId: 1}),
    );
  });

  test('비었으면 적기 버튼을 보여준다', async () => {
    (getSungSongs as jest.Mock).mockResolvedValue([]);
    const r = await mount(<SungSongs {...props} />);
    expect(texts(r)).toContain('아직 적은 노래가 없어요');
    await press(r, '부른 곡 한 번에 적기');
    expect(props.onAdd).toHaveBeenCalled();
  });

  test('못 불러오면 빈 화면이 아니라 다시 시도를 보여준다', async () => {
    (getSungSongs as jest.Mock).mockRejectedValueOnce(new Error('x'));
    const r = await mount(<SungSongs {...props} />);
    expect(texts(r)).not.toContain('아직 적은 노래가 없어요');
    (getSungSongs as jest.Mock).mockResolvedValue([sung(1, 1, '2026-12-25')]);
    await press(r, '다시 시도');
    expect(texts(r)).toContain('노래1');
  });

  test('지우기는 확인을 받고 그 기록만 지운다', async () => {
    (getSungSongs as jest.Mock)
      .mockResolvedValueOnce([
        sung(2, 1, `${YEAR}-12-25`),
        sung(1, 1, `${YEAR}-12-20`),
      ])
      .mockResolvedValue([sung(1, 1, `${YEAR}-12-20`)]);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const r = await mount(<SungSongs {...props} />);
    await press(r, '노래1 12월 25일 기록 지우기');
    expect(deleteSungSong).not.toHaveBeenCalled();
    const ok = alert.mock.calls[0][2]!.find(b => b.text === '지우기')!;
    await act(async () => ok.onPress!());
    await flush();
    expect(deleteSungSong).toHaveBeenCalledWith(2);
    expect(texts(r)).not.toContain('12월 25일');
    expect(texts(r)).toContain('12월 20일');
  });
});

describe('부른 노래 새로고침', () => {
  const rows = [sung(2, 1, `${YEAR}-12-25`), sung(1, 2, `${YEAR}-12-25`)];
  const list = (r: TestRenderer.ReactTestRenderer) =>
    r.root.findAll(n => n.props.onRefresh && 'refreshing' in n.props)[0].props;
  const mountList = () =>
    mount(<SungSongs onPressSong={jest.fn()} onAdd={jest.fn()} />);

  test('지우기 전에 떠난 요청이 늦게 와도 지운 기록이 되살아나지 않는다', async () => {
    (getSungSongs as jest.Mock).mockResolvedValueOnce(rows);
    const r = await mountList();
    let late!: (v: unknown) => void;
    (getSungSongs as jest.Mock)
      .mockReturnValueOnce(new Promise(res => (late = res)))
      .mockResolvedValue([rows[1]]);
    act(() => {
      queryClient.invalidateQueries({queryKey: ['sungSongs']});
    });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    alert.mockClear();
    await press(r, '노래1 12월 25일 기록 지우기');
    const ok = alert.mock.calls[0][2]!.find(b => b.text === '지우기')!;
    await act(async () => ok.onPress!());
    await act(async () => late(rows));
    await flush();
    expect(texts(r)).not.toContain('노래1');
  });

  test('당겼을 때만 새로고침 표시를 보여준다', async () => {
    (getSungSongs as jest.Mock).mockResolvedValueOnce(rows);
    const r = await mountList();
    let done!: (v: unknown) => void;
    (getSungSongs as jest.Mock).mockImplementation(
      () => new Promise(res => (done = res)),
    );
    await act(async () => {
      queryClient.invalidateQueries({queryKey: ['sungSongs']});
    });
    await flush();
    expect(list(r).refreshing).toBe(false);
    await act(async () => done(rows));
    await flush();
    await act(async () => {
      list(r).onRefresh();
    });
    expect(list(r).refreshing).toBe(true);
    await act(async () => done(rows));
    await flush();
    expect(list(r).refreshing).toBe(false);
  });
});

describe('내 키', () => {
  const open = async (myKey: number | null) => {
    const r = await mount(
      <MyKeyButton songId={1} songName="노래1" myKey={myKey} />,
    );
    await press(r, `노래1 내 키 ${myKey === null ? '적기' : keyLabel(myKey)}`);
    return r;
  };

  test('고르면 바로 보이고 저장한다', async () => {
    const r = await open(null);
    expect(has(r, '내 키 지우기')).toBe(false);
    await press(r, '키 -2');
    expect(putMyKey).toHaveBeenCalledWith(1, -2);
    expect(texts(r)).toContain('키 -2');
  });

  test('원키도 적은 것으로 친다', async () => {
    const r = await open(0);
    await press(r, '내 키 지우기');
    expect(putMyKey).toHaveBeenCalledWith(1, null);
    expect(texts(r)).toContain('키 적기');
  });

  test('실패하면 되돌린다', async () => {
    (putMyKey as jest.Mock).mockRejectedValueOnce(new Error('x'));
    const r = await open(3);
    await press(r, '키 -2');
    expect(texts(r)).toContain('키 +3');
    expect(Toast.show).toHaveBeenCalled();
  });
});

describe('한 번에 적기', () => {
  const goBack = jest.fn();
  let focused = true;
  const screen = () =>
    mount(<SungAdditionScreen {...({navigation: {goBack, isFocused: () => focused}} as any)} />);
  const search = async (r: TestRenderer.ReactTestRenderer, q: string) => {
    const input = () => r.root.findByType('SearchInput' as any).props;
    await act(async () => input().setInputText(q));
    await act(async () => input().handleOnSubmit());
    await flush();
  };
  beforeEach(() => {
    focused = true;
    (getKeepLists as jest.Mock).mockResolvedValue([
      {keepListId: 1},
      {keepListId: 2},
    ]);
    (getKeepListSongs as jest.Mock).mockImplementation(async id => ({
      data: {songs: id === 1 ? [song(1), song(2)] : [song(2), song(3)]},
    }));
    (getSearch as jest.Mock).mockResolvedValue({
      data: {songName: [song(2)], artistName: [song(2), song(9)], songNumber: []},
    });
  });

  test('모든 보관함 곡을 한 번씩 보여주고, 검색한 곡까지 모아 적는다', async () => {
    (postSungSongs as jest.Mock).mockResolvedValue(2);
    const r = await screen();
    expect(texts(r).match(/노래2/g)).toHaveLength(1);
    expect(texts(r)).toContain('노래3');
    await press(r, '노래1 고르기');
    await search(r, '아이유');
    expect(getSearch).toHaveBeenCalledWith('아이유');
    expect(texts(r)).not.toContain('노래1');
    await press(r, '노래9 고르기');
    await press(r, '2곡 적기');
    expect(postSungSongs).toHaveBeenCalledWith([1, 9]);
    expect(goBack).toHaveBeenCalled();
    expect((Toast.show as jest.Mock).mock.calls[0][0].text1).toBe(
      '2곡을 적었어요',
    );
  });

  test('다시 누르면 빠지고, 고른 게 없으면 적기 버튼이 없다', async () => {
    const r = await screen();
    await press(r, '노래1 고르기');
    await press(r, '노래1 고르기');
    expect(texts(r)).not.toMatch(/곡 적기/);
  });

  test('실패하면 고른 곡을 그대로 둔다', async () => {
    (postSungSongs as jest.Mock).mockRejectedValue(new Error('x'));
    const r = await screen();
    await press(r, '노래1 고르기');
    await press(r, '1곡 적기');
    expect(goBack).not.toHaveBeenCalled();
    expect(texts(r)).toContain('1곡 적기');
  });

  test('저장하는 사이 화면을 떠났으면 다른 화면을 닫지 않는다', async () => {
    (postSungSongs as jest.Mock).mockImplementation(async () => {
      focused = false;
      return 1;
    });
    const r = await screen();
    await press(r, '노래1 고르기');
    await press(r, '1곡 적기');
    expect(postSungSongs).toHaveBeenCalled();
    expect(goBack).not.toHaveBeenCalled();
  });

  test('검색 결과가 없으면 알려준다', async () => {
    (getSearch as jest.Mock).mockResolvedValue({
      data: {songName: [], artistName: [], songNumber: []},
    });
    const r = await screen();
    await search(r, 'zz');
    expect(texts(r)).toContain('검색 결과가 없어요');
  });
});
