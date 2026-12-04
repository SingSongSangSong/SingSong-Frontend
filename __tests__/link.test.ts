import {isAppDeepLink} from '../src/utils/link';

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
