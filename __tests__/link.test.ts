import {Linking} from 'react-native';
import {initialUrlOnce, isAppDeepLink} from '../src/utils/link';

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
