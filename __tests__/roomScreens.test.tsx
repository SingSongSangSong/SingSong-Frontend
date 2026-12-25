jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    setItem: async () => undefined,
    getItem: async () => null,
    removeItem: async () => undefined,
  },
}));
jest.mock('react-native-config', () => ({HOST: 'https://x.org/api'}));
jest.mock('../src/api/room-api', () => ({
  getMyRoom: jest.fn(),
  openRoom: jest.fn(),
}));
jest.mock('../src/api/member-api', () => ({getMember: jest.fn()}));
jest.mock('../src/api/keep-api', () => ({getKeepV2: jest.fn()}));
jest.mock('../src/utils/keepActions', () => ({addKeep: jest.fn()}));
jest.mock('../src/utils', () => ({
  logButtonClick: jest.fn(),
  showToast: jest.fn(),
}));
const mockShareOpen = jest.fn();
jest.mock('react-native-share', () => ({
  __esModule: true,
  default: {open: (o: object) => mockShareOpen(o)},
}));
const mockInject = jest.fn();
jest.mock('react-native-webview', () => {
  const mockReact = require('react');
  return {
    WebView: mockReact.forwardRef((_: object, ref: any) => {
      mockReact.useImperativeHandle(ref, () => ({
        injectJavaScript: mockInject,
      }));
      return null;
    }),
  };
});
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void) => require('react').useEffect(cb, [cb]),
}));

import React from 'react';
import {BackHandler, Linking, Share} from 'react-native';
import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {WebView} from 'react-native-webview';
import RoomCard from '../src/components/module/RoomCard';
import RoomStartScreen from '../src/screens/playground/RoomStartScreen';
import RoomScreen from '../src/screens/playground/RoomScreen';
import {getMyRoom, openRoom} from '../src/api/room-api';
import {getMember} from '../src/api/member-api';
import {getKeepV2} from '../src/api/keep-api';
import {addKeep} from '../src/utils/keepActions';
import {showToast} from '../src/utils';
import useRoomStore from '../src/store/useRoomStore';

const mine = getMyRoom as jest.Mock;
const open = openRoom as jest.Mock;
const room = {code: 'ABC234', hostKey: 'f'.repeat(32)};
const nav = {
  push: jest.fn(),
  replace: jest.fn(),
  goBack: jest.fn(),
  setOptions: jest.fn(),
};
let r: TestRenderer.ReactTestRenderer;
let qc: QueryClient;
const flush = () =>
  act(async () => {
    await new Promise<void>(res => setTimeout(res, 20));
  });
const mount = async (el: React.ReactElement) => {
  qc = new QueryClient({
    defaultOptions: {queries: {gcTime: Infinity, retry: false}},
  });
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>{el}</QueryClientProvider>,
    );
  });
  await flush();
};
const text = () =>
  r.root
    .findAll(n => (n.type as string) === 'Text')
    .map(n => [].concat(n.props.children).join(''))
    .join('|');
const button = (label: string) =>
  r.root.find(
    n => n.props.accessibilityLabel === label && 'onPress' in n.props,
  );
const type = (label: string, value: string) =>
  act(() =>
    r.root
      .find(n => n.props.accessibilityLabel === label && n.props.onChangeText)
      .props.onChangeText(value),
  );

beforeEach(() => {
  jest.clearAllMocks();
  mine.mockResolvedValue(null);
  (getMember as jest.Mock).mockResolvedValue({data: {nickname: '선우'}});
  useRoomStore.setState({last: null});
});
afterEach(() => {
  act(() => r.unmount());
  qc.clear();
});

describe('놀이터 카드', () => {
  const card = () => mount(<RoomCard navigation={nav as any} />);

  test('방이 없으면 시작 화면으로 간다', async () => {
    await card();
    expect(text()).toContain('코노 방');
    r.root
      .findAll(n => n.props.accessibilityRole === 'button')[0]
      .props.onPress();
    expect(nav.push).toHaveBeenCalledWith('_PlaygroundRoomStart');
  });

  test('열어 둔 방이 있으면 바로 들어간다', async () => {
    mine.mockResolvedValue(room);
    await card();
    expect(text()).toContain('ABC234');
    r.root
      .findAll(n => n.props.accessibilityRole === 'button')[0]
      .props.onPress();
    expect(nav.push).toHaveBeenCalledWith('_PlaygroundRoom', room);
    // 내 방이 열려 있어도 친구 방에 갈 수 있다
    button('코드로 들어가기').props.onPress();
    expect(nav.push).toHaveBeenLastCalledWith('_PlaygroundRoomStart');
  });

  test('옛 서버(404)면 안 보이고 다른 오류면 남는다', async () => {
    mine.mockRejectedValue({response: {status: 404}});
    await card();
    expect(r.toJSON()).toBeNull();
    act(() => r.unmount());
    mine.mockRejectedValue({response: {status: 500}});
    await card();
    expect(text()).toContain('코노 방');
  });
});

describe('시작 화면', () => {
  const start = () =>
    mount(<RoomStartScreen {...({navigation: nav, route: {}} as any)} />);

  test('별명이 미리 들어 있고, 열면 그 방으로 바뀐다', async () => {
    open.mockResolvedValue(room);
    await start();
    await act(async () => button('방 열기').props.onPress());
    expect(open).toHaveBeenCalledWith('선우');
    expect(nav.replace).toHaveBeenCalledWith('_PlaygroundRoom', room);
  });

  test('이름이 비거나 길면 열 수 없다', async () => {
    await start();
    type('내 이름', ' ');
    expect(button('방 열기').props.disabled).toBe(true);
    type('내 이름', '가나다라마바사아자');
    expect(button('방 열기').props.disabled).toBe(true);
    expect(text()).toContain('8자까지');
  });

  test.each([
    [429, '오늘은 방을 더 열 수 없어요'],
    [500, '잠시 후 다시 시도해 주세요'],
  ])('여는 중 %p 오류', async (status, message) => {
    open.mockRejectedValue({response: {status}});
    await start();
    await act(async () => button('방 열기').props.onPress());
    expect(showToast).toHaveBeenCalledWith(message);
    expect(nav.replace).not.toHaveBeenCalled();
    expect(button('방 열기').props.disabled).toBeFalsy();
  });

  test('코드나 링크로 들어간다', async () => {
    await start();
    expect(button('들어가기').props.disabled).toBe(true);
    type('방 코드', 'https://x.org/api/room/xyz789');
    act(() => button('들어가기').props.onPress());
    expect(nav.replace).toHaveBeenCalledWith('_PlaygroundRoom', {
      code: 'XYZ789',
    });
  });

  test('안 쓰는 글자가 든 코드는 이유를 알린다', async () => {
    await start();
    type('방 코드', 'ABC1');
    expect(text()).not.toContain('코드를 다시 확인');
    type('방 코드', 'ABC10O');
    expect(text()).toContain('코드를 다시 확인');
    type('방 코드', 'ABC234');
    expect(text()).not.toContain('코드를 다시 확인');
  });

  test('마지막 방은 7일 동안 보인다', async () => {
    useRoomStore.setState({
      last: {code: 'QQQ222', savedAt: Date.now() - 6 * 86400000},
    });
    await start();
    act(() => button('마지막에 들어간 방 열기').props.onPress());
    expect(nav.replace).toHaveBeenCalledWith('_PlaygroundRoom', {
      code: 'QQQ222',
    });
    act(() => r.unmount());
    useRoomStore.setState({
      last: {code: 'QQQ222', savedAt: Date.now() - 8 * 86400000},
    });
    await start();
    expect(text()).not.toContain('마지막에 들어간 방');
  });
});

describe('방 화면', () => {
  const show = (params: object = room) =>
    mount(<RoomScreen {...({navigation: nav, route: {params}} as any)} />);
  const web = () => r.root.findByType(WebView).props as any;
  const post = async (message: unknown) => {
    await act(async () =>
      web().onMessage({
        nativeEvent: {
          url: 'https://x.org/api/room/ABC234',
          data: typeof message === 'string' ? message : JSON.stringify(message),
        },
      }),
    );
    await flush();
  };
  const injected = () => mockInject.mock.calls.map(c => c[0]).join('\n');

  test('방 주소를 열고, 정말 들어간 뒤에만 코드를 기억한다', async () => {
    await show();
    expect(web().source.uri).toBe(
      `https://x.org/api/room/ABC234?lang=ko#host=${room.hostKey}`,
    );
    expect(useRoomStore.getState().last).toBeNull();
    await post({type: 'in'});
    expect(useRoomStore.getState().last?.code).toBe('ABC234');
  });

  test('담기: 결과를 화면에 알린다', async () => {
    await show();
    (addKeep as jest.Mock).mockResolvedValue(true);
    await post({type: 'keep', songId: 7});
    expect(addKeep).toHaveBeenCalledWith(7);
    expect(injected()).toContain('onKept(7,true)');

    mockInject.mockClear();
    (addKeep as jest.Mock).mockResolvedValue(null); // 시트를 닫음
    await post({type: 'keep', songId: 7});
    expect(injected()).toContain('onKept(7,false)');

    mockInject.mockClear();
    (addKeep as jest.Mock).mockRejectedValue(new Error('x'));
    await post({type: 'keep', songId: 7});
    expect(injected()).toContain('onKept(7,false)');
    expect(showToast).toHaveBeenCalledWith('잠시 후 다시 시도해 주세요');
  });

  test('내 보관함을 넘긴다', async () => {
    await show();
    (getKeepV2 as jest.Mock).mockResolvedValue({
      data: {
        songs: [{songId: 1, songName: '"곡\n', singerName: '가수', album: 'a'}],
      },
    });
    await post({type: 'keeps'});
    expect(injected()).toContain(
      'onKeeps([{"songId":1,"songName":"\\"곡\\n","singerName":"가수"}])',
    );
    mockInject.mockClear();
    (getKeepV2 as jest.Mock).mockRejectedValue(new Error('x'));
    await post({type: 'keeps'});
    expect(injected()).toContain('onKeeps(null)');
  });

  test('공유하고, 모르는 말은 무시한다', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({} as any);
    await show();
    await post({type: 'share', text: '들어와'});
    expect(share).toHaveBeenCalledWith({message: '들어와'});
    for (const bad of [
      'not json',
      'null',
      {type: 'keep', songId: '7'},
      {type: 'share'},
      {type: 'x'},
    ]) {
      await post(bad);
    }
    expect(addKeep).not.toHaveBeenCalled();
    expect(share).toHaveBeenCalledTimes(1);
    share.mockRestore();
  });

  test('카드 이미지를 공유하고, 이미지가 아니면 무시한다', async () => {
    const image = 'data:image/png;base64,iVBORw0KGgo=';
    await show();
    await post({type: 'in'});
    expect(injected()).toContain('window.canShareCard=true');
    mockShareOpen.mockResolvedValue({});
    await post({type: 'card', image});
    expect(mockShareOpen).toHaveBeenCalledWith({
      url: image,
      useInternalStorage: true,
    });
    expect(showToast).not.toHaveBeenCalled();

    mockShareOpen.mockRejectedValue(new Error('User did not share'));
    await post({type: 'card', image});
    expect(showToast).not.toHaveBeenCalled(); // 공유 창을 닫은 것
    mockShareOpen.mockRejectedValue(new Error('no space'));
    await post({type: 'card', image});
    expect(showToast).toHaveBeenCalledWith('공유하지 못했어요');

    mockShareOpen.mockClear();
    await post({type: 'card', image: 'file:///etc/hosts'});
    await post({type: 'card'});
    expect(mockShareOpen).not.toHaveBeenCalled();
  });

  test('다른 주소는 방 안에서 열지 않는다', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await show();
    const ask = web().onShouldStartLoadWithRequest;
    expect(ask({url: 'https://x.org/api/room/ABC234'})).toBe(true);
    expect(ask({url: 'https://apps.apple.com/app/id1'})).toBe(false);
    expect(openURL).toHaveBeenCalledWith('https://apps.apple.com/app/id1');
    openURL.mockClear();
    expect(ask({url: 'javascript:alert(1)'})).toBe(false);
    expect(openURL).not.toHaveBeenCalled();
    openURL.mockRestore();
  });

  test('뒤로 가기는 방 안의 창부터 닫는다', async () => {
    let back: Function = () => false;
    const spy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_, fn) => {
        back = fn;
        return {remove: jest.fn()};
      });
    const options = () => nav.setOptions.mock.calls.at(-1)[0];
    await show();
    expect(back()).toBe(false); // 화면을 나간다
    expect(options().gestureEnabled).toBe(true);

    await post({type: 'inner', on: true});
    expect(back()).toBe(true);
    expect(injected()).toContain('window.onBack()');
    expect(options().gestureEnabled).toBe(false); // iOS 밀어서 뒤로
    mockInject.mockClear();
    options().headerLeft().props.onPress();
    expect(injected()).toContain('window.onBack()');
    expect(nav.goBack).not.toHaveBeenCalled();

    await post({type: 'inner', on: false});
    expect(back()).toBe(false);
    options().headerLeft().props.onPress();
    expect(nav.goBack).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  test.each([
    [502, true],
    [429, true],
    [404, false], // "없는 방이에요"는 웹 화면이 그린다
  ])('서버가 %p를 주면 다시 시도 화면: %p', async (statusCode, retry) => {
    await show();
    act(() => web().onHttpError({nativeEvent: {statusCode}}));
    expect(text().includes('연결하지 못했어요')).toBe(retry);
  });

  test('못 불러오면 다시 시도할 수 있다', async () => {
    await show();
    act(() => web().onError());
    expect(text()).toContain('연결하지 못했어요');
    act(() => button('다시 시도').props.onPress());
    expect(web().source.uri).toContain('/room/ABC234');
  });

  test('웹 화면이 죽으면 다시 연다', async () => {
    await show();
    const before = r.root.findByType(WebView).instance ?? web();
    act(() => {
      web().onRenderProcessGone();
    });
    expect(web()).not.toBe(before);
    act(() => web().onContentProcessDidTerminate());
    expect(web().source.uri).toContain('/room/ABC234');
  });
});
