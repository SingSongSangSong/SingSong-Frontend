jest.mock('../src/api/songRequest-api', () => ({
  getSongRequests: jest.fn(),
  putSongRequestLink: jest.fn(),
  rotateSongRequestLink: jest.fn(),
  doneSongRequest: jest.fn(),
  reportSongRequest: jest.fn(),
  clearSongRequestBlocks: jest.fn(),
  clearSongRequests: jest.fn(),
}));
jest.mock('../src/api/explore-api', () => ({postSing: jest.fn()}));
jest.mock('../src/utils/keepActions', () => ({addKeep: jest.fn()}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  showToast: jest.fn(),
}));
jest.mock('react-native-view-shot', () => ({captureRef: jest.fn()}));
jest.mock('react-native-share', () => ({
  __esModule: true,
  default: {open: jest.fn()},
}));
const mockGoLogin = jest.fn();
let mockGuest = false;
jest.mock('../src/hooks/useGuestLogin', () => () => ({
  isGuest: mockGuest,
  goLogin: mockGoLogin,
}));
let mockFocus: () => void | (() => void) = () => {};
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void | (() => void)) => {
    mockFocus = cb;
  },
}));
const mockGetMember = jest.fn();
jest.mock('../src/api/member-api', () => ({
  getMember: () => mockGetMember(),
}));

import React from 'react';
import {
  Alert,
  AppState,
  RefreshControl,
  Share,
  Switch,
  TextInput,
} from 'react-native';
import ShareImage from 'react-native-share';
import {captureRef} from 'react-native-view-shot';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import QrCode from '../src/components/module/QrCode';
import SongRequestScreen from '../src/screens/playground/SongRequestScreen';
import {postSing} from '../src/api/explore-api';
import {addKeep} from '../src/utils/keepActions';
import {showToast} from '../src/utils';

const mocks = jest.requireMock('../src/api/songRequest-api') as Record<
  string,
  jest.Mock
>;
const sing = postSing as jest.Mock;
const link = {url: 'https://x/api/r/a', displayName: '선우', isOpen: true};
const song = (songId: number, ...names: string[]) => ({
  songId,
  songNumber: 1000 + songId,
  songName: `곡${songId}`,
  singerName: '가수',
  album: '',
  requests: names.map((nickname, i) => ({
    requestId: songId * 10 + i,
    nickname,
    createdAt: new Date(2026, 11, 22, 21, i).toISOString(),
  })),
});
const two = {link, songs: [song(1, '민수', '지은'), song(2, '익명')]};
const setOptions = jest.fn();
let r: TestRenderer.ReactTestRenderer;
let qc: QueryClient;
let invalidate: jest.SpyInstance;

// 화면에 들어온다. 다시 읽는 타이머는 테스트가 끝나면 끈다
let leave: void | (() => void);
const focus = () =>
  act(async () => {
    leave = mockFocus();
  });

const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
const mount = async (data: unknown) => {
  mocks.getSongRequests.mockResolvedValue(data);
  qc = new QueryClient({
    defaultOptions: {queries: {retry: false, gcTime: Infinity}},
  });
  invalidate = jest.spyOn(qc, 'invalidateQueries');
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <SongRequestScreen {...({navigation: {setOptions}} as any)} />
      </QueryClientProvider>,
    );
  });
  await flush();
};
const text = () =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const buttons = (label: string) =>
  r.root.findAll(
    n => n.props.accessibilityLabel === label && n.props.onPress !== undefined,
  );
const press = async (label: string) => {
  const b = buttons(label)[0];
  if (!b) {
    throw new Error(`no button: ${label} in ${text()}`);
  }
  await act(async () => {
    await b.props.onPress();
  });
  await flush();
};
const disabled = (label: string) => Boolean(buttons(label)[0].props.disabled);

beforeEach(() => {
  jest.clearAllMocks();
  mockGuest = false;
  mockGetMember
    .mockReset()
    .mockResolvedValue({data: {nickname: '노래하는선우입니다'}});
  Object.values(mocks).forEach(m => m.mockReset().mockResolvedValue(undefined));
  sing.mockReset().mockResolvedValue(undefined);
});
afterEach(() => {
  leave?.();
  leave = undefined;
  jest.useRealTimers();
  act(() => r.unmount());
  qc.clear();
});

describe('링크 만들기', () => {
  test('별명 앞 8자를 채워 두고, 비우면 막고, 만들면 목록이 나온다', async () => {
    await mount({link: null, songs: []});
    const input = () => r.root.findByType(TextInput);
    await flush(); // 목록 다음에 회원 정보를 읽는다
    expect(input().props.value).toBe('노래하는선우입니');
    act(() => input().props.onChangeText('  '));
    expect(disabled('링크 만들기')).toBe(true);
    act(() => input().props.onChangeText(' 선우 '));
    mocks.putSongRequestLink.mockResolvedValue(link);
    mocks.getSongRequests.mockResolvedValue({link, songs: []});
    await press('링크 만들기');
    expect(mocks.putSongRequestLink).toHaveBeenCalledWith({
      displayName: '선우',
    });
    expect(text()).toContain('링크를 보내면 여기에 신청곡이 모여요');
  });

  test('별명을 못 읽어도 직접 쓰면 만들 수 있다', async () => {
    mockGetMember.mockRejectedValue(new Error('x'));
    await mount({link: null, songs: []});
    expect(r.root.findByType(TextInput).props.value).toBe('');
    act(() => r.root.findByType(TextInput).props.onChangeText('선우'));
    expect(disabled('링크 만들기')).toBe(false);
  });

  test('실패하면 알리고 화면에 남는다', async () => {
    await mount({link: null, songs: []});
    mocks.putSongRequestLink.mockRejectedValue(new Error('x'));
    await press('링크 만들기');
    expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
    expect(buttons('링크 만들기').length).toBeGreaterThan(0);
  });

  test('게스트는 로그인으로 간다', async () => {
    mockGuest = true;
    await mount({link: null, songs: []});
    expect(text()).toContain('로그인하면 신청곡을 받을 수 있어요');
    await press('로그인하고 링크 만들기');
    expect(mockGoLogin).toHaveBeenCalled();
    expect(mocks.putSongRequestLink).not.toHaveBeenCalled();
  });
});

describe('목록', () => {
  test('신청 수, 곡, 번호, 신청한 사람', async () => {
    await mount(two);
    for (const t of ['받은 신청곡 3', '곡1', 'TJ 1001', '민수, 지은', '익명']) {
      expect(text()).toContain(t);
    }
  });

  test('링크 공유', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({} as any);
    await mount({link, songs: []});
    await press('링크 공유');
    expect(share).toHaveBeenCalledWith({
      message: '나 노래방에서 뭐 부를까? 신청곡 받아요 🎤\nhttps://x/api/r/a',
    });
    expect(buttons('하나 뽑기')).toHaveLength(0);
  });

  test('닫힌 링크는 표시하고 공유를 막는다', async () => {
    await mount({...two, link: {...link, isOpen: false}});
    expect(text()).toContain('지금은 신청을 받지 않아요');
    expect(disabled('링크 공유')).toBe(true);
    expect(disabled('QR')).toBe(true);
  });

  test('불렀어요: 부른 기록 뒤에 목록에서 빼고, 두 번 눌러도 한 번', async () => {
    await mount(two);
    const order: string[] = [];
    sing.mockImplementation(async () => {
      order.push('sing');
    });
    mocks.doneSongRequest.mockImplementation(async () => {
      order.push('done');
    });
    mocks.getSongRequests.mockResolvedValue({link, songs: [two.songs[1]]});
    const b = buttons('곡1 불렀어요')[0];
    await act(async () => {
      b.props.onPress();
      b.props.onPress();
    });
    await flush();
    expect(order).toEqual(['sing', 'done']);
    expect(sing).toHaveBeenCalledWith(1);
    expect(text()).not.toContain('곡1');
    expect(invalidate).toHaveBeenCalledWith({queryKey: ['explore']});
  });

  test('불렀어요에서 빼기가 실패하면 곡이 남고 다시 누를 수 있다', async () => {
    await mount(two);
    mocks.doneSongRequest.mockRejectedValueOnce(new Error('x'));
    await press('곡1 불렀어요');
    expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
    expect(text()).toContain('곡1');
    mocks.getSongRequests.mockResolvedValue({link, songs: [two.songs[1]]});
    await press('곡1 불렀어요');
    expect(text()).not.toContain('곡1');
  });

  test('담기는 신청을 남긴다', async () => {
    await mount(two);
    (addKeep as jest.Mock).mockResolvedValue(true);
    await press('곡1 담기');
    expect(addKeep).toHaveBeenCalledWith(1);
    expect(showToast).toHaveBeenCalledWith('보관함에 담았어요');
    expect(text()).toContain('곡1');
  });

  test('지우기는 부른 기록을 남기지 않는다', async () => {
    await mount(two);
    await press('곡1 더 보기');
    await press('지우기');
    expect(mocks.doneSongRequest).toHaveBeenCalledWith(1);
    expect(sing).not.toHaveBeenCalled();
    expect(buttons('지우기')).toHaveLength(0);
  });

  test('신고: 한 명이면 바로, 여럿이면 고른 사람만', async () => {
    await mount(two);
    await press('곡2 더 보기');
    await press('신고하고 그만 받기');
    expect(mocks.reportSongRequest).toHaveBeenLastCalledWith(20);
    expect(showToast).toHaveBeenCalledWith('이 사람의 신청은 더 안 받아요');
    await press('곡1 더 보기');
    await press('신고하고 그만 받기');
    expect(mocks.reportSongRequest).toHaveBeenCalledTimes(1);
    await press('지은 12/22 21:01 신고하기');
    expect(mocks.reportSongRequest).toHaveBeenLastCalledWith(11);
  });

  test('하나 뽑기: 서버를 안 부르고, 다시 뽑으면 다른 곡', async () => {
    await mount(two);
    const calls = mocks.getSongRequests.mock.calls.length;
    await press('하나 뽑기');
    const picked = () =>
      r.root.find(n => n.props.testID === 'picked-song').props.children;
    for (let i = 0; i < 5; i++) {
      const before = picked();
      await press('다시 뽑기');
      expect(picked()).not.toBe(before);
    }
    expect(mocks.getSongRequests.mock.calls.length).toBe(calls);
  });

  test('돌아오면 다시 읽고, 못 읽으면 다시 시도할 수 있다', async () => {
    await mount({link, songs: []});
    mocks.getSongRequests.mockResolvedValue(two);
    await focus();
    await flush();
    expect(text()).toContain('받은 신청곡 3');
    act(() => r.unmount());

    mocks.getSongRequests.mockReset();
    await mount(undefined);
    expect(text()).toContain('불러오지 못했어요');
    mocks.getSongRequests.mockResolvedValue(two);
    await press('다시 시도');
    expect(text()).toContain('받은 신청곡 3');
  });
});

describe('QR', () => {
  test('이름과 QR을 보이고 이미지로 공유한다', async () => {
    await mount(two);
    await press('QR');
    expect(text()).toContain('선우에게 노래 신청하기');
    expect(r.root.findByType(QrCode).props.value).toBe(link.url);
    (captureRef as jest.Mock).mockResolvedValue('file://a.png');
    await press('이미지로 공유하기');
    expect(ShareImage.open).toHaveBeenCalledWith({url: 'file://a.png'});

    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (ShareImage.open as jest.Mock).mockRejectedValueOnce(
      new Error('User did not share'),
    );
    await press('이미지로 공유하기');
    expect(alert).not.toHaveBeenCalled();
    (captureRef as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    await press('이미지로 공유하기');
    expect(alert).toHaveBeenCalledWith('공유하지 못했어요');
  });
});

describe('설정', () => {
  const open = async () => {
    const {headerRight} = setOptions.mock.calls.at(-1)[0];
    await act(async () => headerRight().props.onPress());
  };
  // 확인 창에서 마지막(실행) 단추를 누른다
  const confirm = () =>
    jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, b) => {
      b?.at(-1)?.onPress?.();
    });

  test('링크가 없으면 설정이 없다', async () => {
    await mount({link: null, songs: []});
    expect(setOptions.mock.calls.at(-1)[0].headerRight()).toBeNull();
  });

  test('이름을 바꾼다', async () => {
    await mount(two);
    await open();
    const input = r.root.findByType(TextInput);
    expect(input.props.value).toBe('선우');
    expect(disabled('이름 저장')).toBe(true);
    act(() => input.props.onChangeText(' 노래왕 '));
    mocks.putSongRequestLink.mockResolvedValue({
      ...link,
      displayName: '노래왕',
    });
    await press('이름 저장');
    expect(mocks.putSongRequestLink).toHaveBeenCalledWith({
      displayName: '노래왕',
    });
    expect(text()).toContain('받은 신청곡 3');
  });

  test('신청 받기를 끄고, 실패하면 되돌린다', async () => {
    await mount(two);
    await open();
    const toggle = () => r.root.findByType(Switch);
    mocks.putSongRequestLink.mockRejectedValueOnce(new Error('x'));
    await act(async () => toggle().props.onValueChange(false));
    await flush();
    expect(toggle().props.value).toBe(true);
    expect(text()).toContain('잠시 후 다시 시도해 주세요');
    mocks.putSongRequestLink.mockResolvedValue({...link, isOpen: false});
    mocks.getSongRequests.mockResolvedValue({
      ...two,
      link: {...link, isOpen: false},
    });
    await act(async () => toggle().props.onValueChange(false));
    await flush();
    expect(mocks.putSongRequestLink).toHaveBeenLastCalledWith({isOpen: false});
    expect(toggle().props.value).toBe(false);
  });

  test.each([
    [
      '새 링크 만들기',
      'rotateSongRequestLink',
      '옛 링크는 바로 닫혀요. 새로 만들까요?',
    ],
    [
      '받은 신청 모두 지우기',
      'clearSongRequests',
      '받은 신청곡을 모두 지울까요?',
    ],
  ])('%s: 확인한 뒤에만', async (label, name, message) => {
    await mount(two);
    await open();
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await press(label);
    expect(alert.mock.calls[0][1]).toBe(message);
    expect(mocks[name]).not.toHaveBeenCalled();
    confirm();
    mocks.rotateSongRequestLink.mockResolvedValue({
      ...link,
      url: 'https://new',
    });
    await press(label);
    expect(mocks[name]).toHaveBeenCalledTimes(1);
  });

  test('막은 사람 모두 풀기', async () => {
    await mount(two);
    await open();
    await press('막은 사람 모두 풀기');
    expect(mocks.clearSongRequestBlocks).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith('막은 사람을 모두 풀었어요');
  });
});

describe('새 신청이 바로 보인다', () => {
  const zero = {link, songs: []};

  test('QR을 닫으면 다시 읽는다', async () => {
    await mount(zero);
    await press('QR');
    mocks.getSongRequests.mockResolvedValue(two);
    await press('닫기');
    expect(text()).toContain('받은 신청곡 3');
  });

  test('앱으로 돌아오거나 15초가 지나면 다시 읽고, 화면을 떠나면 멈춘다', async () => {
    let onChange: (s: string) => void = () => {};
    const remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _: string,
      cb: (s: string) => void,
    ) => {
      onChange = cb;
      return {remove};
    }) as any);
    await mount(zero);
    const calls = () => mocks.getSongRequests.mock.calls.length;
    jest.useFakeTimers();
    await focus();
    let before = calls();
    await act(async () => onChange('background'));
    expect(calls()).toBe(before);
    await act(async () => onChange('active'));
    expect(calls()).toBe(before + 1);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(15000);
    });
    expect(calls()).toBe(before + 2);
    before = calls();
    leave?.();
    expect(remove).toHaveBeenCalled();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(60000);
    });
    expect(calls()).toBe(before);
    jest.useRealTimers();
  });

  test('당겨서 새로고침', async () => {
    await mount(zero);
    mocks.getSongRequests.mockResolvedValue(two);
    await act(async () => r.root.findByType(RefreshControl).props.onRefresh());
    await flush();
    expect(text()).toContain('받은 신청곡 3');
  });

  test('늦게 온 옛 목록이 방금 바꾼 링크를 되돌리지 않는다', async () => {
    await mount(two);
    let late: (v: unknown) => void = () => {};
    mocks.getSongRequests.mockReturnValueOnce(new Promise(res => (late = res)));
    await focus();
    const closed = {...link, isOpen: false};
    mocks.getSongRequests.mockResolvedValue({...two, link: closed});
    mocks.putSongRequestLink.mockResolvedValue(closed);
    await act(async () =>
      setOptions.mock.calls.at(-1)[0].headerRight().props.onPress(),
    );
    await act(async () => r.root.findByType(Switch).props.onValueChange(false));
    late(two);
    await flush();
    expect(r.root.findByType(Switch).props.value).toBe(false);
  });
});

test('담기가 끝날 때까지 다른 시트를 열 수 없다(iOS는 Modal 둘을 못 띄운다)', async () => {
  await mount(two);
  let finish: (v: boolean) => void = () => {};
  (addKeep as jest.Mock).mockReturnValue(new Promise(res => (finish = res)));
  act(() => {
    buttons('곡1 담기')[0].props.onPress();
  });
  for (const label of [
    '곡1 담기',
    '곡2 담기',
    '곡2 더 보기',
    'QR',
    '하나 뽑기',
  ]) {
    expect(disabled(label)).toBe(true);
  }
  expect(setOptions.mock.calls.at(-1)[0].headerRight().props.disabled).toBe(
    true,
  );
  await act(async () => finish(true));
  expect(disabled('곡2 더 보기')).toBe(false);
});

test('시트에서 보내는 동안은 안 닫히고, 실패하면 시트에 알린다', async () => {
  await mount(two);
  await press('곡1 더 보기');
  let fail: (e: Error) => void = () => {};
  mocks.doneSongRequest.mockReturnValue(new Promise((_, rej) => (fail = rej)));
  act(() => {
    buttons('지우기')[0].props.onPress();
  });
  await press('닫기');
  expect(buttons('지우기').length).toBeGreaterThan(0);
  await act(async () => fail(new Error('x')));
  expect(text()).toContain('잠시 후 다시 시도해 주세요');
  await press('닫기');
  await press('곡2 더 보기');
  expect(text()).not.toContain('잠시 후 다시 시도해 주세요');
});

test('신고한 신청은 다시 읽기가 실패해도 사라진다', async () => {
  await mount(two);
  mocks.getSongRequests.mockRejectedValue(new Error('x'));
  await press('곡2 더 보기');
  await press('신고하고 그만 받기');
  expect(text()).not.toContain('곡2');
  expect(text()).toContain('곡1');
});

test('이름은 8자까지: 넘으면 알려 주고 막는다. 서버가 거절하면 다른 이름을 권한다', async () => {
  await mount({link: null, songs: []});
  const input = () => r.root.findByType(TextInput);
  expect(input().props.maxLength).toBeUndefined(); // iOS에서 마지막 글자의 받침이 안 쳐진다
  act(() => input().props.onChangeText('가나다라마바사아자'));
  expect(text()).toContain('8자까지 쓸 수 있어요');
  expect(disabled('링크 만들기')).toBe(true);
  act(() => input().props.onChangeText('ㅤ'));
  mocks.putSongRequestLink.mockRejectedValue({response: {status: 400}});
  await press('링크 만들기');
  expect(showToast).toHaveBeenCalledWith('다른 이름을 써 주세요');
});

test('닫힌 빈 목록은 링크를 보내라고 하지 않는다', async () => {
  await mount({link: {...link, isOpen: false}, songs: []});
  expect(text()).not.toContain('링크를 보내면');
  expect(text()).toContain('받은 신청곡이 없어요');
});
