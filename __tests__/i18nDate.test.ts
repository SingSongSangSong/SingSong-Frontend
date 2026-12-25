import {applyLang} from '../src/i18n';
import {
  formatDate,
  formatDateComment,
  formatDatePost,
  formatDateString,
} from '../src/utils/date';
import {dayTitle} from '../src/utils/sung';

const NOW = new Date(2026, 11, 25, 15, 0);
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
});
afterEach(() => {
  jest.useRealTimers();
  applyLang('ko');
});
const at = (...a: [number, number, number, number, number]) =>
  new Date(...a).toString();

test('한국어 날짜는 전과 같다', () => {
  expect(formatDateString('2026-12-05-09')).toBe('12월 5일 09시 기준');
  expect(formatDateComment(at(2026, 11, 25, 14, 50))).toBe('10분 전');
  expect(formatDateComment(at(2026, 5, 7, 9, 5))).toBe('06/07');
  expect(formatDateComment(at(2025, 5, 7, 9, 5))).toBe('25/06/07');
  expect(formatDatePost(at(2026, 5, 7, 9, 5))).toBe('06/07 09:05');
  expect(formatDatePost(at(2025, 5, 7, 9, 5))).toBe('25/06/07 09:05');
  expect(formatDate(at(2026, 5, 7, 9, 5))).toBe('06.07');
  expect(dayTitle('2026-12-25', NOW)).toBe('12월 25일');
  expect(dayTitle('2025-12-25', NOW)).toBe('2025년 12월 25일');
});

test('영어는 달 이름을 써서 월과 일이 헷갈리지 않는다', () => {
  applyLang('en');
  expect(formatDateString('2026-12-05-09')).toBe('As of Dec 5, 09:00 (KST)');
  expect(formatDateComment(at(2026, 11, 25, 14, 50))).toBe('10 min ago');
  expect(formatDateComment(at(2026, 11, 25, 14, 0))).toBe('1 hour ago');
  expect(formatDateComment(at(2026, 5, 7, 9, 5))).toBe('Jun 7');
  expect(formatDateComment(at(2025, 5, 7, 9, 5))).toBe('Jun 7, 2025');
  expect(formatDatePost(at(2026, 5, 7, 9, 5))).toBe('Jun 7 09:05');
  expect(formatDate(at(2026, 5, 7, 9, 5))).toBe('Jun 7');
  expect(dayTitle('2026-12-25', NOW)).toBe('Dec 25');
  expect(dayTitle('2025-12-25', NOW)).toBe('Dec 25, 2025');
});

test('태국어도 서기로 적는다', () => {
  applyLang('th');
  expect(dayTitle('2025-12-25', NOW)).toContain('2025');
});
