import AsyncStorage from '@react-native-async-storage/async-storage';
import {applyLang, getLang} from '../src/i18n';
import {LANG, toLang, useLangStore} from '../src/store/useLangStore';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {getItem: jest.fn(), setItem: jest.fn()},
}));
const storage = AsyncStorage as unknown as {
  getItem: jest.Mock;
  setItem: jest.Mock;
};

let phone = 'ko-KR';
const saved = (values: Record<string, string>) =>
  storage.getItem.mockImplementation(async (k: string) => values[k] ?? null);

beforeEach(() => {
  jest.clearAllMocks();
  storage.setItem.mockResolvedValue(undefined);
  jest
    .spyOn(Intl, 'DateTimeFormat')
    .mockImplementation(
      () => ({resolvedOptions: () => ({locale: phone})} as any),
    );
  applyLang('ko');
  useLangStore.setState({lang: 'ko', ready: false, notice: null});
});
afterEach(() => jest.restoreAllMocks());

test.each([
  ['ko-KR', 'ko'],
  ['en-US', 'en'],
  ['vi-VN', 'vi'],
  ['th_TH', 'th'],
  ['zh', 'zh'],
  ['zh-CN', 'zh'],
  ['zh-Hans-SG', 'zh'],
  ['zh-Hans-HK', 'zh'],
  ['zh-TW', 'zh-TW'],
  ['zh_HK', 'zh-TW'],
  ['zh-MO', 'zh-TW'],
  ['zh-Hant-US', 'zh-TW'],
  ['zh-Hant_TW', 'zh-TW'],
  ['ja', 'ja'],
  ['ja_JP', 'ja'],
  ['id-ID', 'id'],
  ['in-ID', 'id'],
  ['fr-FR', 'en'],
  ['', 'en'],
])('폰 언어 %s는 %s', (locale, lang) => {
  expect(toLang(locale)).toBe(lang);
});

test('새로 설치하면 폰 언어로 시작하고 저장한다', async () => {
  phone = 'vi-VN';
  saved({});
  await useLangStore.getState().init();
  expect(useLangStore.getState()).toMatchObject({
    lang: 'vi',
    ready: true,
    notice: null,
  });
  expect(getLang()).toBe('vi');
  expect(storage.setItem).toHaveBeenCalledWith(LANG, 'vi');
});

test.each(['ACCESS_TOKEN', 'REFRESH_TOKEN', 'isGuest', 'THEME_MODE'])(
  '%s가 있으면 쓰던 사람이라 영어 폰이어도 한국어로 시작하고 한 번 알린다',
  async key => {
    phone = 'en-US';
    saved({[key]: 'x'});
    await useLangStore.getState().init();
    expect(useLangStore.getState()).toMatchObject({
      lang: 'ko',
      ready: true,
      notice: 'en',
    });
    expect(storage.setItem).toHaveBeenCalledWith(LANG, 'ko');
  },
);

test('쓰던 사람의 폰이 한국어면 알리지 않는다', async () => {
  phone = 'ko-KR';
  saved({ACCESS_TOKEN: 'x'});
  await useLangStore.getState().init();
  expect(useLangStore.getState().notice).toBeNull();
});

test('고른 언어가 폰 언어보다 먼저다', async () => {
  phone = 'en-US';
  saved({[LANG]: 'th', ACCESS_TOKEN: 'x'});
  await useLangStore.getState().init();
  expect(useLangStore.getState()).toMatchObject({lang: 'th', notice: null});
  expect(storage.setItem).not.toHaveBeenCalled();
});

test('모르는 값이 저장돼 있으면 처음처럼 정한다', async () => {
  phone = 'en-US';
  saved({[LANG]: 'xx'});
  await useLangStore.getState().init();
  expect(useLangStore.getState()).toMatchObject({lang: 'en', ready: true});
});

test('저장소를 못 읽으면 한국어로 켜지고, 그 값을 저장하지 않는다', async () => {
  phone = 'en-US';
  storage.getItem.mockRejectedValue(new Error('disk'));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await useLangStore.getState().init();
  expect(useLangStore.getState()).toMatchObject({lang: 'ko', ready: true});
  expect(storage.setItem).not.toHaveBeenCalled();
});

test('언어를 고르면 바로 바뀌고 저장된다', async () => {
  await useLangStore.getState().setLang('id');
  expect(getLang()).toBe('id');
  expect(useLangStore.getState().lang).toBe('id');
  expect(storage.setItem).toHaveBeenCalledWith(LANG, 'id');
});

test('두 번 불러도 한 번만 정한다', async () => {
  phone = 'en-US';
  saved({ACCESS_TOKEN: 'x'});
  await useLangStore.getState().init();
  saved({ACCESS_TOKEN: 'x', [LANG]: 'ko'});
  await useLangStore.getState().init();
  expect(useLangStore.getState().notice).toBe('en');
});
