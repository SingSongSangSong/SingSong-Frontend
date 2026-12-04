import {isVersionLower} from '../src/utils/version';

test.each([
  ['1.5.8', '1.5.10', true],
  ['1.5.10', '1.5.8', false],
  ['1.6.0', '1.6.0', false],
  ['1.6', '1.6.1', true],
  ['2.0.0', '1.99.99', false],
  ['1.5.8', '1.6.0', true],
])('isVersionLower(%s, %s) is %p', (a, b, expected) => {
  expect(isVersionLower(a, b)).toBe(expected);
});
