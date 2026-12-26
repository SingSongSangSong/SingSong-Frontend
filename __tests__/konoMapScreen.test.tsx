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
jest.mock('@mj-studio/react-native-naver-map', () => {
  const R = require('react');
  const {View} = require('react-native');
  const NaverMapView = R.forwardRef((p: object, ref: unknown) => {
    R.useImperativeHandle(ref, () => ({animateCameraTo: jest.fn()}));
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
import {getKono, getKonos} from '../src/api/kono-api';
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
