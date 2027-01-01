import React from 'react';
import {StyleSheet} from 'react-native';
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => '1'), // 권한 창은 이미 한 번 띄웠다
    setItem: jest.fn(async () => {}),
  },
}));
jest.mock('react-native-permissions', () => ({
  check: jest.fn(),
  request: jest.fn(),
  openSettings: jest.fn(),
  PERMISSIONS: {
    IOS: {LOCATION_WHEN_IN_USE: 'ios.loc'},
    ANDROID: {ACCESS_FINE_LOCATION: 'android.loc'},
  },
  RESULTS: {
    GRANTED: 'granted',
    LIMITED: 'limited',
    DENIED: 'denied',
    BLOCKED: 'blocked',
  },
}));
jest.mock('../src/api/kono-api', () => ({
  getKonos: jest.fn(async () => ({konos: [], truncated: false})),
  getKono: jest.fn(),
  getKonoSongs: jest.fn(async () => ({konos: [], nearest: null})),
}));
jest.mock('../src/hooks/useGuestLogin', () => ({
  __esModule: true,
  default: () => ({isGuest: false, goLogin: jest.fn()}),
}));
jest.mock('../src/utils', () => ({logPageView: jest.fn()}));
jest.mock('../src/utils/toast', () => ({showToast: jest.fn()}));
jest.mock('../src/components/kono/KonoSheet', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
const mockAnimate = jest.fn();
const mockToScreen = jest.fn();
jest.mock('@mj-studio/react-native-naver-map', () => {
  const R = require('react');
  const {View} = require('react-native');
  const NaverMapView = R.forwardRef((p: object, ref: unknown) => {
    R.useImperativeHandle(ref, () => ({
      animateCameraTo: mockAnimate,
      coordinateToScreen: mockToScreen,
    }));
    return R.createElement(View, p);
  });
  return {NaverMapView, NaverMapMarkerOverlay: View};
});
jest.mock('react-native-svg', () => {
  const {View} = require('react-native');
  return {__esModule: true, default: View, Circle: View, Path: View};
});

import TestRenderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Geolocation from '@react-native-community/geolocation';
import {check, request} from 'react-native-permissions';
import {getKono, getKonos, getKonoSongs} from '../src/api/kono-api';
import {applyLang} from '../src/i18n';
import KonoSheet from '../src/components/kono/KonoSheet';
import KonoMapScreen from '../src/screens/kono/KonoMapScreen';

const region = (latitude: number, longitude: number) => ({
  latitude,
  longitude,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
});
const GANGNAM_REGION = region(37.49, 127.02);
const BUSAN_REGION = region(35.15, 129.05);

const render = async () => {
  const qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <QueryClientProvider client={qc}>
        <KonoMapScreen
          {...({navigation: {}, route: {name: '_KonoMap'}} as any)}
        />
      </QueryClientProvider>,
    );
  });
  const map = r.root.findAll(
    n => typeof n.props.onCameraIdle === 'function',
  )[0];
  const idle = async (rg: object) =>
    act(async () => map.props.onCameraIdle({region: rg}));
  return {r, idle};
};

beforeEach(() => jest.clearAllMocks());

it('loads konos around my location, not 강남역 first', async () => {
  (check as jest.Mock).mockResolvedValue('granted');
  const {r, idle} = await render();
  await idle(GANGNAM_REGION); // 지도가 처음 강남역에서 멈춘다
  expect(getKonos).not.toHaveBeenCalled();

  const found = (Geolocation.getCurrentPosition as jest.Mock).mock.calls[0][0];
  await act(async () =>
    found({coords: {latitude: 35.155, longitude: 129.055}}),
  );
  await idle(BUSAN_REGION); // 내 위치로 옮긴 뒤 멈춘다
  expect(getKonos).toHaveBeenCalledTimes(1);
  expect((getKonos as jest.Mock).mock.calls[0][0].minLat).toBe(35.15);
  act(() => r.unmount());
});

it('falls back to 강남역 when location is not allowed', async () => {
  (check as jest.Mock).mockResolvedValue('denied');
  const {r, idle} = await render();
  await idle(GANGNAM_REGION);
  expect(getKonos).toHaveBeenCalledTimes(1);
  expect((getKonos as jest.Mock).mock.calls[0][0].minLat).toBe(37.49);
  act(() => r.unmount());
});

it('falls back to 강남역 when my location cannot be found', async () => {
  (check as jest.Mock).mockResolvedValue('granted');
  const {r, idle} = await render();
  const failed = (Geolocation.getCurrentPosition as jest.Mock).mock.calls[0][1];
  await act(async () => failed({code: 3}));
  await idle(GANGNAM_REGION);
  expect(getKonos).toHaveBeenCalledTimes(1);
  act(() => r.unmount());
});

it('lets me rate only within 50m of the kono', async () => {
  (check as jest.Mock).mockResolvedValue('granted');
  const at = (m: number) => ({
    konoId: m,
    name: `${m}m`,
    lat: 35.155 + m / 111195, // 위도 1도 ≈ 111,195m
    lng: 129.055,
    coin: true,
    rated: false,
  });
  (getKonos as jest.Mock).mockResolvedValue({
    konos: [at(40), at(70)],
    truncated: false,
  });
  (getKono as jest.Mock).mockResolvedValue({});
  const {r, idle} = await render();
  const found = (Geolocation.getCurrentPosition as jest.Mock).mock.calls[0][0];
  await act(async () =>
    found({coords: {latitude: 35.155, longitude: 129.055}}),
  );
  await idle(BUSAN_REGION);
  // react-query는 결과를 setTimeout으로 알린다 — 코노 목록이 그려질 때까지 기다린다
  await act(() => new Promise(res => setTimeout(res, 0)));
  const canRateAt = async (m: number) => {
    const marker = r.root.findAll(
      n =>
        typeof n.props.onTap === 'function' && n.props.latitude === at(m).lat,
    )[0];
    await act(async () => marker.props.onTap());
    const calls = (KonoSheet as unknown as jest.Mock).mock.calls;
    return calls[calls.length - 1][0].canRate;
  };
  expect(await canRateAt(40)).toBe(true);
  expect(await canRateAt(70)).toBe(false);
  act(() => r.unmount());
});

const NOTICE = '위치를 켜면 내 주변 코노를 보고 평가할 수 있어요';
const notice = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAll(n => n.props.accessibilityLabel === NOTICE);

it('tells me why rating needs location when it is off, and asks again on tap', async () => {
  (check as jest.Mock).mockResolvedValue('denied');
  const {r} = await render();
  expect(notice(r).length).toBeGreaterThan(0);
  await act(async () => notice(r)[0].props.onPress());
  expect(request).toHaveBeenCalledTimes(1); // 다시 물어본다
  act(() => r.unmount());
});

it('위치 안내가 두 줄이 되어도 띠가 화면 밖으로 넘치지 않는다', async () => {
  (check as jest.Mock).mockResolvedValue('denied');
  const {r} = await render();
  const text = notice(r)[0].find(
    n => typeof n.type === 'string' && n.props.children === NOTICE,
  );
  expect(StyleSheet.flatten(text.props.style).flexShrink).toBe(1);
  act(() => r.unmount());
});

it('shows the location notice when my location cannot be found', async () => {
  (check as jest.Mock).mockResolvedValue('granted');
  const {r} = await render();
  const failed = (Geolocation.getCurrentPosition as jest.Mock).mock.calls[0][1];
  await act(async () => failed({code: 2}));
  expect(notice(r).length).toBeGreaterThan(0);
  act(() => r.unmount());
});

it('hides the location notice once my location is known', async () => {
  (check as jest.Mock).mockResolvedValue('granted');
  const {r} = await render();
  expect(notice(r)).toHaveLength(0); // 찾는 중엔 띄우지 않는다
  const found = (Geolocation.getCurrentPosition as jest.Mock).mock.calls[0][0];
  await act(async () =>
    found({coords: {latitude: 35.155, longitude: 129.055}}),
  );
  expect(notice(r)).toHaveLength(0);
  act(() => r.unmount());
});

it('rechecks location when I come back from Settings', async () => {
  const {AppState} = require('react-native');
  const listeners: ((s: string) => void)[] = [];
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_: unknown, fn: unknown) => {
      listeners.push(fn as (s: string) => void);
      return {remove: jest.fn()};
    });
  (check as jest.Mock).mockResolvedValue('blocked');
  const {r} = await render();
  expect(notice(r).length).toBeGreaterThan(0);

  (check as jest.Mock).mockResolvedValue('granted'); // 설정에서 켜고 돌아온다
  await act(async () => listeners.forEach(fn => fn('active')));
  const found = (Geolocation.getCurrentPosition as jest.Mock).mock.calls[0][0];
  await act(async () =>
    found({coords: {latitude: 35.155, longitude: 129.055}}),
  );
  expect(notice(r)).toHaveLength(0);
  act(() => r.unmount());
});

// 네이버 지도는 zh-CN만 중국어로 그린다. zh와 zh-TW는 영어로 나온다(2026-12-26 에뮬레이터 확인).
it.each([
  ['ko', undefined],
  ['th', 'en'],
  ['zh', 'zh-CN'],
  ['zh-TW', 'en'],
  ['ja', 'ja'],
] as const)('%s 앱의 지도 언어는 %s', async (lang, locale) => {
  applyLang(lang);
  const {r} = await render();
  const map = r.root.findAll(
    n => typeof n.props.onCameraIdle === 'function',
  )[0];
  expect(map.props.locale).toBe(locale);
  act(() => r.unmount());
  applyLang('ko');
});

describe('떠다니는 노래', () => {
  const spot = (konoId: number, titles: string[]) => ({
    konoId,
    name: `코노${konoId}`,
    lat: 37.49 + konoId / 1000,
    lng: 127.02,
    coin: true,
    rated: false,
    songs: titles.map((songName, i) => ({
      songId: konoId * 10 + i,
      songNumber: 1,
      songName,
      artistName: '가수',
      mine: false,
    })),
  });
  const bubbles = (r: TestRenderer.ReactTestRenderer) => [
    ...new Set(
      r.root
        .findAll(n => /^song-bubble-/.test(n.props.testID ?? ''))
        .map(n => n.props.testID),
    ),
  ];
  const changed = (r: TestRenderer.ReactTestRenderer) =>
    r.root.findAll(n => typeof n.props.onCameraChanged === 'function')[0].props;

  beforeEach(() => {
    (check as jest.Mock).mockResolvedValue('denied');
    (getKonos as jest.Mock).mockResolvedValue({konos: [], truncated: false});
    (getKono as jest.Mock).mockResolvedValue({});
    mockToScreen.mockImplementation(async ({latitude}) => ({
      isValid: true,
      screenX: 200,
      screenY: (latitude - 37.49) * 100000, // 1번 코노 100, 2번 200 …
    }));
  });

  it('코노 위에 띄우고, 누르면 그 코노 카드에 노래를 보인다', async () => {
    const spots = [spot(1, ['가', '나']), spot(2, ['다'])];
    (getKonoSongs as jest.Mock).mockResolvedValue({
      konos: spots,
      nearest: null,
    });
    const {r, idle} = await render();
    await idle(GANGNAM_REGION);
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    expect(bubbles(r)).toEqual(['song-bubble-1', 'song-bubble-2']);

    await act(async () =>
      r.root
        .findAll(n => n.props.testID === 'song-bubble-1' && n.props.onPress)[0]
        .props.onPress(),
    );
    expect((KonoSheet as jest.Mock).mock.lastCall[0].songs).toEqual(
      spots[0].songs,
    );

    // 지도를 움직이는 동안은 옛 자리에 남지 않는다
    act(() => changed(r).onCameraChanged());
    expect(bubbles(r)).toEqual([]);
    await idle(GANGNAM_REGION);
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    expect(bubbles(r)).toHaveLength(2);
    act(() => r.unmount());
  });

  it('겹치거나 화면 밖이면 그리지 않는다', async () => {
    mockToScreen.mockImplementation(async ({latitude}) => ({
      isValid: true,
      screenX: latitude > 37.4925 ? -5 : 200,
      screenY: 200,
    }));
    (getKonoSongs as jest.Mock).mockResolvedValue({
      konos: [spot(1, ['가']), spot(2, ['나']), spot(3, ['다'])],
      nearest: null,
    });
    const {r, idle} = await render();
    await idle(GANGNAM_REGION);
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    expect(bubbles(r)).toEqual(['song-bubble-1']);
    act(() => r.unmount());
  });

  it('받은 범위 안이라도 화면 밖이면 그곳으로 옮겨 준다', async () => {
    const off = {...spot(1, ['가']), lat: 37.4899}; // 화면 바로 아래
    (getKonoSongs as jest.Mock).mockResolvedValue({
      konos: [off],
      nearest: null,
    });
    const {r, idle} = await render();
    await idle(GANGNAM_REGION);
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    act(() =>
      r.root
        .findAll(
          n => n.props.testID === 'kono-song-nearest' && n.props.onPress,
        )[0]
        .props.onPress(),
    );
    expect(mockAnimate).toHaveBeenLastCalledWith({
      latitude: 37.4899,
      longitude: 127.02,
      zoom: 15,
    });
    act(() => r.unmount());
  });

  it('비어 있으면 가장 가까운 노래로 옮겨 준다', async () => {
    (getKonoSongs as jest.Mock).mockResolvedValue({
      konos: [],
      nearest: {lat: 35.1, lng: 129},
    });
    const {r, idle} = await render();
    await idle(GANGNAM_REGION);
    await act(async () => new Promise<void>(done => setTimeout(done, 20)));
    act(() =>
      r.root
        .findAll(
          n => n.props.testID === 'kono-song-nearest' && n.props.onPress,
        )[0]
        .props.onPress(),
    );
    expect(mockAnimate).toHaveBeenCalledWith({
      latitude: 35.1,
      longitude: 129,
      zoom: 15,
    });
    act(() => r.unmount());
  });
});

describe('근처에 떠 있는 노래가 없을 때의 불렀어요 안내', () => {
  const HINT = '코노에서 ‘불렀어요’를 누르면 여기에 노래를 띄울 수 있어요';
  const hints = (r: TestRenderer.ReactTestRenderer) =>
    r.root.findAll(n => typeof n.type === 'string' && n.props.children === HINT)
      .length;
  const pass = (ms: number) =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('들어왔을 때 잠깐 보이고, 사라진 뒤에는 지도를 옮겨도 다시 뜨지 않는다', async () => {
    (check as jest.Mock).mockResolvedValue('denied');
    (getKonoSongs as jest.Mock).mockResolvedValue({konos: [], nearest: null});
    const {r, idle} = await render();
    await idle(GANGNAM_REGION);
    await pass(10);
    expect(hints(r)).toBe(1);

    await idle(BUSAN_REGION); // 보이는 동안 옮겨도 시간이 처음부터 다시 가지 않는다
    await pass(5000);
    expect(hints(r)).toBe(0);

    await idle(GANGNAM_REGION);
    await pass(100);
    expect(hints(r)).toBe(0);
    act(() => r.unmount());
  });
});
