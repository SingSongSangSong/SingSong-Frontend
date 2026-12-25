import {applyLang, getLang, msg, t} from '../src/i18n';

jest.mock('../src/i18n/en', () => ({
  __esModule: true,
  default: {
    '{n}곡 담기': 'Add {n} {n|song|songs}',
    '{name}과 비슷': 'Like {name}',
    검색: 'Search',
  },
}));
jest.mock('../src/i18n/vi', () => ({
  __esModule: true,
  default: {'{n}곡 담기': 'Thêm {n} bài'},
}));

afterEach(() => applyLang('ko'));

test('한국어는 문장이 그대로이고 자리만 채운다', () => {
  expect(getLang()).toBe('ko');
  expect(t('{n}곡 담기', {n: 3})).toBe('3곡 담기');
  expect(t('검색')).toBe('검색');
});

test('영어는 하나와 여럿을 가른다', () => {
  applyLang('en');
  expect(t('{n}곡 담기', {n: 1})).toBe('Add 1 song');
  expect(t('{n}곡 담기', {n: 0})).toBe('Add 0 songs');
  expect(t('{n}곡 담기', {n: 3})).toBe('Add 3 songs');
});

test('번역이 없으면 영어, 영어도 없으면 한국어', () => {
  applyLang('vi');
  expect(t('{n}곡 담기', {n: 2})).toBe('Thêm 2 bài');
  expect(t('검색')).toBe('Search');
  expect(t('처음 보는 문장')).toBe('처음 보는 문장');
});

test('값에 든 자리 모양과 특수 글자는 건드리지 않는다', () => {
  applyLang('en');
  expect(t('{name}과 비슷', {name: '{n} $& $1'})).toBe('Like {n} $& $1');
});

test('Object에 원래 있는 이름도 문장으로만 본다', () => {
  applyLang('en');
  expect(t('constructor')).toBe('constructor');
});

test('msg는 표시만 하고 그대로 돌려준다', () => {
  applyLang('en');
  expect(msg('검색')).toBe('검색');
});
