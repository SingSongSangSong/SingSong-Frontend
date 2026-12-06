import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  applyThemeMode,
  contrast,
  designatedColor,
  palettes,
} from '../src/constants/colors';
import {THEME_MODE, useThemeStore} from '../src/store/useThemeStore';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {getItem: jest.fn(), setItem: jest.fn()},
}));
const storage = AsyncStorage as unknown as {
  getItem: jest.Mock;
  setItem: jest.Mock;
};

beforeEach(() => {
  jest.clearAllMocks();
  applyThemeMode('dark');
  useThemeStore.setState({mode: 'dark', ready: false});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('두 팔레트의 이름이 같다', () => {
  expect(Object.keys(palettes.light).sort()).toEqual(
    Object.keys(palettes.dark).sort(),
  );
});

test('모든 값이 #RRGGBB다', () => {
  for (const p of [palettes.dark, palettes.light]) {
    for (const v of Object.values(p)) {
      expect(v).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  }
});

test.each(['dark', 'light'] as const)('%s 대비 4.5 이상', mode => {
  const p = palettes[mode];
  for (const fg of [p.TEXT, p.TEXT_MUTED, p.ACCENT]) {
    for (const bg of [p.BG, p.SURFACE]) {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(contrast(p.ON_ACCENT, p.ACCENT)).toBeGreaterThanOrEqual(4.5);
});

test('contrast 기준값', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
});

test('applyThemeMode가 designatedColor 값을 바꾼다', () => {
  applyThemeMode('light');
  expect(designatedColor.BG).toBe(palettes.light.BG);
  applyThemeMode('dark');
  expect(designatedColor.BG).toBe(palettes.dark.BG);
});

test('고정 색은 모드와 무관하다', () => {
  for (const k of [
    'KAKAO_YELLOW',
    'TJORANGE',
    'GREEN',
    'RED',
    'RED2',
    'FIXED_WHITE',
    'FIXED_BLACK',
  ] as const) {
    expect(palettes.light[k]).toBe(palettes.dark[k]);
  }
});

test('init: 저장 값이 light면 light, ready가 true', async () => {
  storage.getItem.mockResolvedValue('light');
  await useThemeStore.getState().init();
  expect(storage.getItem).toHaveBeenCalledWith(THEME_MODE);
  expect(useThemeStore.getState()).toMatchObject({
    mode: 'light',
    ready: true,
  });
  expect(designatedColor.BG).toBe(palettes.light.BG);
});

test.each([null, '', 'blue'])('init: 저장 값 %p는 dark', async v => {
  storage.getItem.mockResolvedValue(v);
  await useThemeStore.getState().init();
  expect(useThemeStore.getState()).toMatchObject({mode: 'dark', ready: true});
});

test('init: 읽기가 실패해도 dark로 ready', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  storage.getItem.mockRejectedValue(new Error('x'));
  await useThemeStore.getState().init();
  expect(useThemeStore.getState()).toMatchObject({mode: 'dark', ready: true});
});

test('setMode: 값 적용·상태·저장', async () => {
  storage.setItem.mockResolvedValue(undefined);
  await useThemeStore.getState().setMode('light');
  expect(designatedColor.BG).toBe(palettes.light.BG);
  expect(useThemeStore.getState().mode).toBe('light');
  expect(storage.setItem).toHaveBeenCalledWith('THEME_MODE', 'light');
});

test('setMode: 저장이 실패해도 모드는 바뀐다', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  storage.setItem.mockRejectedValue(new Error('x'));
  await expect(
    useThemeStore.getState().setMode('light'),
  ).resolves.toBeUndefined();
  expect(useThemeStore.getState().mode).toBe('light');
});

test.each(['dark', 'light'] as const)('%s: 보라 이름은 ACCENT와 같다', mode => {
  const p = palettes[mode];
  for (const k of [
    'VIOLET',
    'VIOLET2',
    'VIOLET3',
    'VIOLET4',
    'PURPLE',
  ] as const) {
    expect(p[k]).toBe(p.ACCENT);
  }
});

test('다크 기준값', () => {
  expect(palettes.dark.ACCENT).toBe('#2BB3E0');
  expect(palettes.dark.BG).toBe('#0E0F12');
});

test('모드에 맞춰 내비게이션 바 버튼 색을 정한다', async () => {
  const {NativeModules} = require('react-native');
  const setNavigationBarLight = jest.fn();
  NativeModules.SystemBars = {setNavigationBarLight};
  storage.getItem.mockResolvedValueOnce('light');
  await useThemeStore.getState().init();
  await useThemeStore.getState().setMode('dark');
  expect(setNavigationBarLight.mock.calls).toEqual([[true], [false]]);
  delete NativeModules.SystemBars;
});
