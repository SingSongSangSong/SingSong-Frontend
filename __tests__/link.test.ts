import {Linking} from 'react-native';
import {applyLang} from '../src/i18n';
import {initialUrlOnce, isAppDeepLink, policyUrl} from '../src/utils/link';

test.each([
  ['singsongsangsong://song/1', true],
  ['singsongsangsong://', true],
  ['https://evil.example/x', false],
  ['intent://x#Intent;scheme=singsongsangsong;end', false],
  [' singsongsangsong://song/1', false],
  ['SINGSONGSANGSONG://song/1', false],
  ['', false],
  [undefined, false],
  [123, false],
])('isAppDeepLink(%p) is %p', (url, expected) => {
  expect(isAppDeepLink(url)).toBe(expected);
});

describe('initialUrlOnce', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test('첫 번째만 링크를 준다', async () => {
    const spy = jest
      .spyOn(Linking, 'getInitialURL')
      .mockResolvedValue('singsongsangsong://song/1');
    const once = initialUrlOnce();
    expect(await once()).toBe('singsongsangsong://song/1');
    expect(await once()).toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('getInitialURL이 끝나지 않아도 150ms 뒤에 null로 풀린다', async () => {
    jest.useFakeTimers();
    jest
      .spyOn(Linking, 'getInitialURL')
      .mockReturnValue(new Promise<string | null>(() => {}));
    const pending = initialUrlOnce()();
    await jest.advanceTimersByTimeAsync(150);
    await expect(pending).resolves.toBeNull();
  });
});

describe('policyUrl', () => {
  afterEach(() => applyLang('ko'));

  test('한국어는 한국어판, 다른 언어는 모두 영어판을 연다', () => {
    expect(policyUrl('terms')).toContain('ac414a53adc349868bb7c3584d1bb8b9');
    expect(policyUrl('privacy')).toContain('01eeabc64725442fac5c2ad91c6ab4a9');
    (['en', 'vi', 'th', 'id'] as const).forEach(lang => {
      applyLang(lang);
      expect(policyUrl('terms')).toContain('442743b14fbd809097d7c00db5ee7f19');
      expect(policyUrl('privacy')).toContain(
        '442743b14fbd804caaade2638c534811',
      );
    });
  });
});
